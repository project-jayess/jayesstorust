use crate::jayess_scene_data::Scene;
use crate::jayess_scene_input::Input;
use crate::jayess_scene_interaction::{event, Event};
use crate::jayess_scene_shape::Shape;
use crate::jayess_scene_text_focus::{Focus, Target};
use crate::jayess_scene_text_layout::Caret;
use crate::jayess_xml_tree::Element;
use std::rc::Rc;

#[derive(Default)]
pub(crate) struct ControlFocus {
    active: Option<Rc<str>>,
    armed: Option<Rc<str>>,
}

impl ControlFocus {
    pub(crate) fn active(&self) -> Option<Rc<str>> {
        self.active.clone()
    }

    pub(crate) fn focus(&mut self, scene: &Scene, target: Rc<str>, events: &mut Vec<Event>) -> bool {
        if !focusable(scene, &target) {
            return false;
        }
        self.move_to(Some(target), events);
        true
    }

    pub(crate) fn update(
        &mut self,
        scene: &Scene,
        input: &Input,
        target: Option<&Rc<str>>,
        events: &mut Vec<Event>,
    ) -> Option<Rc<str>> {
        if self
            .active
            .as_deref()
            .is_some_and(|id| !focusable(scene, id))
        {
            self.move_to(None, events);
        }
        match (input.kind.as_ref(), input.key.as_deref()) {
            ("blur" | "close", _) => self.move_to(None, events),
            ("mouseDown", _) if input.button.as_deref() == Some("left") => {
                let target = target.and_then(|id| {
                    let selected = scene.focus_owner(id).unwrap_or(id);
                    focusable(scene, selected).then(|| Rc::from(selected))
                });
                self.move_to(target, events);
            }
            ("keyDown", Some("tab")) if !input.composing && !input.shortcut => {
                let id = self.next(scene, input.shift);
                self.move_to(id.clone(), events);
                return id;
            }
            ("keyDown" | "keyUp", Some("enter" | "space")) if !input.composing => {
                self.activate(scene, input, events);
            }
            _ => {}
        }
        None
    }

    fn move_to(&mut self, target: Option<Rc<str>>, events: &mut Vec<Event>) {
        if self.active == target {
            return;
        }
        if let Some(id) = self.active.take() {
            if self.armed.take().is_some() {
                events.push(event("statechange", id.clone(), (None, None), None, false));
            }
            events.push(event("blur", id, (None, None), None, false));
        }
        if let Some(id) = &target {
            events.push(event("focus", id.clone(), (None, None), None, false));
        }
        self.active = target;
    }

    fn next(&self, scene: &Scene, reverse: bool) -> Option<Rc<str>> {
        let targets: Vec<&str> = scene
            .paint_order()
            .filter_map(|(element, shapes)| {
                eligible(element, shapes)
                    .then(|| element.attributes.get("id"))
                    .flatten()
                    .map(String::as_str)
            })
            .collect();
        let current = targets
            .iter()
            .position(|id| Some(*id) == self.active.as_deref());
        let index = match (current, reverse) {
            (_, _) if targets.is_empty() => return None,
            (Some(index), false) => (index + 1) % targets.len(),
            (Some(0) | None, true) => targets.len() - 1,
            (Some(index), true) => index - 1,
            (None, false) => 0,
        };
        Some(Rc::from(targets[index]))
    }

    fn activate(&mut self, scene: &Scene, input: &Input, events: &mut Vec<Event>) {
        let Some(id) = &self.active else { return };
        if !scene
            .element(id)
            .is_some_and(|element| flag(element, "focusable"))
            || scene.slot(id).is_some_and(|(_, shapes)| editable(shapes))
        {
            return;
        }
        if input.kind.as_ref() == "keyDown" && !input.shortcut && self.armed.is_none() {
            self.armed = input.key.clone();
            events.push(event("statechange", id.clone(), (None, None), None, true));
        } else if input.kind.as_ref() == "keyUp"
            && self.armed == input.key
            && self.armed.take().is_some()
        {
            events.push(event("statechange", id.clone(), (None, None), None, false));
            events.push(event("click", id.clone(), (None, None), None, false));
        }
    }
}

pub(crate) fn focus_text(scene: &Scene, id: &Rc<str>) -> Option<Focus> {
    let (slot, shapes) = scene.slot(id)?;
    let (copy, text) = shapes.iter().enumerate().find_map(|(copy, shape)| {
        let text = shape.text()?;
        text.options.editable.then_some((copy, text))
    })?;
    let mut focus = Focus::new(
        Target { slot, copy },
        id.clone(),
        text.content.clone(),
        Caret::new(0),
        &text.options,
    );
    focus.dragging = false;
    Some(focus)
}

fn focusable(scene: &Scene, id: &str) -> bool {
    scene
        .element(id)
        .zip(scene.slot(id))
        .is_some_and(|(element, (_, shapes))| eligible(element, shapes))
}

fn eligible(element: &Element, shapes: &[Shape]) -> bool {
    !shapes.is_empty()
        && !flag(element, "disabled")
        && (flag(element, "focusable") || editable(shapes))
}

fn editable(shapes: &[Shape]) -> bool {
    shapes
        .iter()
        .any(|shape| shape.text().is_some_and(|text| text.options.editable))
}

fn flag(element: &Element, name: &str) -> bool {
    element.attributes.get(name).map(String::as_str) == Some("true")
}
