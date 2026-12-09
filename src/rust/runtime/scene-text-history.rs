use crate::jayess_scene_text_layout::Caret;
use std::{
    collections::VecDeque,
    rc::Rc,
    time::{Duration, Instant},
};

#[derive(Clone)]
pub(crate) struct Snapshot {
    pub(crate) text: Rc<str>,
    pub(crate) caret: Caret,
    pub(crate) anchor: usize,
}

#[derive(Clone, Copy, PartialEq, Eq)]
pub(crate) enum Edit {
    Insert,
    Backspace,
    Delete,
    Replace,
}

#[derive(Default)]
pub(crate) struct History {
    undo: VecDeque<Snapshot>,
    redo: Vec<Snapshot>,
    latest: Option<(Edit, Instant)>,
}

impl History {
    pub(crate) fn record(&mut self, before: Snapshot, kind: Edit, now: Instant) {
        let grouped = kind != Edit::Replace
            && self.latest.is_some_and(|(previous, time)| {
                previous == kind && now.duration_since(time) < Duration::from_millis(300)
            });
        if !grouped {
            if self.undo.len() == 128 {
                self.undo.pop_front();
            }
            self.undo.push_back(before);
        }
        self.latest = Some((kind, now));
        self.redo.clear();
    }

    pub(crate) fn separate(&mut self) {
        self.latest = None;
    }

    pub(crate) fn restore(&mut self, current: Snapshot, redo: bool) -> Option<Snapshot> {
        self.separate();
        if redo {
            let next = self.redo.pop()?;
            self.undo.push_back(current);
            Some(next)
        } else {
            let previous = self.undo.pop_back()?;
            self.redo.push(current);
            Some(previous)
        }
    }
}
