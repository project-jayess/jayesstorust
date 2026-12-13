use crate::jayess_scene_input::Input;
use crate::jayess_scene_text_history::{Edit, History, Snapshot};
use crate::jayess_scene_text_layout::{Caret, TextLayout};
use crate::jayess_scene_text_options::{normalize_value, TextOptions};
use std::{ops::Range, rc::Rc, time::Instant};
use unicode_segmentation::UnicodeSegmentation;

#[derive(Clone, Copy, PartialEq, Eq, PartialOrd, Ord)]
pub(crate) struct Target {
    pub(crate) slot: usize,
    pub(crate) copy: usize,
}

#[derive(PartialEq)]
pub(crate) struct Overlay {
    pub(crate) target: Target,
    pub(crate) caret: Option<Caret>,
    pub(crate) selection: Range<usize>,
}

pub(crate) struct Focus {
    pub(crate) target: Target,
    pub(crate) id: Rc<str>,
    pub(crate) value: Snapshot,
    pub(crate) dragging: bool,
    pub(crate) masked: bool,
    pub(crate) single_line: bool,
    desired_x: Option<f32>,
    history: History,
    editable: bool,
    selectable: bool,
    visible: bool,
    last_action: Instant,
}

impl Focus {
    pub(crate) fn new(
        target: Target,
        id: Rc<str>,
        text: Rc<str>,
        caret: Caret,
        options: &TextOptions,
    ) -> Self {
        Self {
            target,
            id,
            value: Snapshot {
                text,
                caret,
                anchor: caret.offset,
            },
            editable: options.editable,
            selectable: options.selectable,
            dragging: options.selectable,
            masked: options.masked,
            single_line: options.single_line,
            visible: true,
            desired_x: None,
            history: History::default(),
            last_action: Instant::now(),
        }
    }

    pub(crate) fn sync(&mut self, text: &Rc<str>, options: &TextOptions) {
        self.editable = options.editable;
        self.selectable = options.selectable;
        self.masked = options.masked;
        self.single_line = options.single_line;
        if &self.value.text != text {
            let offset = next_boundary(text, self.value.caret.offset.min(text.len()));
            self.value = Snapshot {
                text: text.clone(),
                caret: Caret::new(offset),
                anchor: offset,
            };
            self.history = History::default();
            self.desired_x = None;
        }
        if !self.selectable {
            self.value.anchor = self.value.caret.offset;
            self.dragging = false;
        }
    }

    pub(crate) fn selection(&self) -> Range<usize> {
        let (a, b) = (self.value.anchor, self.value.caret.offset);
        a.min(b)..a.max(b)
    }

    pub(crate) fn overlay(&self) -> Overlay {
        Overlay {
            target: self.target,
            caret: (self.editable && self.visible).then_some(self.value.caret),
            selection: self.selection(),
        }
    }

    pub(crate) fn tick(&mut self) -> bool {
        let visible = self.last_action.elapsed().as_millis() / 530 % 2 == 0;
        self.editable && std::mem::replace(&mut self.visible, visible) != visible
    }

    pub(crate) fn move_to(&mut self, caret: Caret, extend: bool) {
        self.desired_x = None;
        self.move_caret(caret, extend, Instant::now());
    }

    fn move_caret(&mut self, caret: Caret, extend: bool, now: Instant) {
        if !(extend && self.selectable) {
            self.value.anchor = caret.offset;
        }
        self.value.caret = caret;
        self.history.separate();
        self.activate(now);
    }

    fn activate(&mut self, now: Instant) {
        self.visible = true;
        self.last_action = now;
    }

    pub(crate) fn commit(&mut self, text: &str) {
        if self.editable && !text.is_empty() {
            let text = normalize_value(text, self.single_line);
            if text.is_empty() { return; }
            let range = self.selection();
            let kind = if range.is_empty() && !text.contains('\n') {
                Edit::Insert
            } else {
                Edit::Replace
            };
            self.replace(range, &text, kind, Instant::now());
        }
    }

    pub(crate) fn submits(&self, input: &Input) -> bool {
        self.editable && self.single_line && !input.composing && !input.shortcut
            && input.kind.as_ref() == "keyDown" && input.key.as_deref() == Some("enter")
    }

    pub(crate) fn clipboard_command(&self, input: &Input) -> Option<&'static str> {
        if input.kind.as_ref() != "keyDown" || !input.shortcut || input.composing {
            return None;
        }
        match input.key.as_deref() {
            Some("c") if self.selectable && !self.masked => Some("copy"),
            Some("x") if self.editable && self.selectable && !self.masked => Some("cut"),
            Some("v") if self.editable => Some("paste"),
            _ => None,
        }
    }

    pub(crate) fn replace_selection(&mut self, value: &str) -> bool {
        self.replace_range(value, self.selection())
    }

    pub(crate) fn replace_value(&mut self, value: &str) -> bool {
        self.replace_range(value, 0..self.value.text.len())
    }

    fn replace_range(&mut self, value: &str, range: Range<usize>) -> bool {
        if !self.editable {
            return false;
        }
        let text = normalize_value(value, self.single_line);
        if (!value.is_empty() && text.is_empty()) || self.value.text[range.clone()] == text {
            return false;
        }
        self.replace(range, &text, Edit::Replace, Instant::now());
        true
    }

    pub(crate) fn key(&mut self, input: &Input, layout: &TextLayout<'_>) {
        let Some(key) = input.key.as_deref() else {
            return;
        };
        let now = Instant::now();
        if input.shortcut {
            match key {
                "a" if self.selectable => {
                    self.value.anchor = 0;
                    self.move_to(Caret::new(self.value.text.len()), true);
                }
                "z" if self.editable => {
                    if let Some(value) = self.history.restore(self.value.clone(), input.shift) {
                        self.value = value;
                        self.desired_x = None;
                        self.activate(now);
                    }
                }
                _ => {}
            }
            return;
        }
        match key {
            "left" | "right" | "home" | "end" => {
                let caret = self.horizontal(key, input.shift, layout);
                self.move_to(caret, input.shift);
            }
            "up" | "down" => {
                let current = self.value.caret;
                let x = *self
                    .desired_x
                    .get_or_insert_with(|| layout.caret_x(current));
                let caret = layout.vertical(current, if key == "up" { -1 } else { 1 }, x);
                self.move_caret(caret, input.shift, now);
            }
            "backspace" | "delete" if self.editable => self.delete(key == "backspace", now),
            _ => {}
        }
    }

    fn horizontal(&self, key: &str, extend: bool, layout: &TextLayout<'_>) -> Caret {
        let caret = self.value.caret;
        if key == "home" || key == "end" {
            return layout.edge(caret, key == "end");
        }
        let left = key == "left";
        let range = self.selection();
        let text = &self.value.text;
        Caret::new(if !extend && !range.is_empty() {
            if left {
                range.start
            } else {
                range.end
            }
        } else if left {
            previous_boundary(text, caret.offset)
        } else {
            following_boundary(text, caret.offset)
        })
    }

    fn delete(&mut self, backspace: bool, now: Instant) {
        let mut range = self.selection();
        let kind = if !range.is_empty() {
            Edit::Replace
        } else if backspace {
            range.start = previous_boundary(&self.value.text, range.start);
            Edit::Backspace
        } else {
            range.end = following_boundary(&self.value.text, range.end);
            Edit::Delete
        };
        if !range.is_empty() {
            self.replace(range, "", kind, now);
        }
    }

    fn replace(&mut self, range: Range<usize>, inserted: &str, kind: Edit, now: Instant) {
        let mut text = self.value.text.to_string();
        let end = range.start + inserted.len();
        text.replace_range(range, inserted);
        if self.value.text.as_ref() != text {
            self.history.record(self.value.clone(), kind, now);
        }
        let offset = next_boundary(&text, end);
        self.value = Snapshot {
            text: Rc::from(text),
            caret: Caret::new(offset),
            anchor: offset,
        };
        self.desired_x = None;
        self.activate(now);
    }
}

fn previous_boundary(text: &str, offset: usize) -> usize {
    text.grapheme_indices(true)
        .map(|(i, _)| i)
        .take_while(|i| *i < offset)
        .last()
        .unwrap_or(0)
}

fn following_boundary(text: &str, offset: usize) -> usize {
    next_boundary(text, offset.saturating_add(1))
}

fn next_boundary(text: &str, offset: usize) -> usize {
    text.grapheme_indices(true)
        .map(|(i, _)| i)
        .find(|i| *i >= offset)
        .unwrap_or(text.len())
}
