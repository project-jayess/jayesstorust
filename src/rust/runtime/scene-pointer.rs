use crate::jayess_scene_input::Input;
use crate::jayess_scene_interaction::{event, Event};
use std::rc::Rc;

#[derive(Default)]
pub(crate) struct Pointer {
    hovered: Option<Rc<str>>,
    pressed: Option<Rc<str>>,
}

impl Pointer {
    pub(crate) fn pressed(&self) -> Option<Rc<str>> {
        self.pressed.clone()
    }

    pub(crate) fn update(&mut self, input: &Input, target: Option<Rc<str>>) -> Vec<Event> {
        let Input {
            kind, x, y, button, ..
        } = input;
        let mut events = Vec::new();
        let point = (*x, *y);
        let leaving = matches!(kind.as_ref(), "mouseLeave" | "blur" | "close");
        if (leaving || matches!(kind.as_ref(), "mouseMove" | "mouseDown" | "mouseUp"))
            && self.hovered != target
        {
            if let Some(previous) = self.hovered.take() {
                let pressed = self.pressed.as_ref() == Some(&previous);
                events.push(event("mouseout", previous, point, button.clone(), pressed));
            }
            if let Some(current) = target.clone() {
                let pressed = self.pressed.as_ref() == Some(&current);
                events.push(event("mouseover", current, point, button.clone(), pressed));
            }
            self.hovered = target.clone();
        }
        let click = kind.as_ref() == "mouseUp" && button.as_deref() == Some("left")
            && self.pressed == target;
        let pressed = match (kind.as_ref(), button.as_deref()) {
            ("mouseDown", Some("left")) => target,
            ("mouseUp", Some("left")) => None,
            _ if leaving => None,
            _ => return events,
        };
        if self.pressed != pressed {
            if let Some(previous) = self.pressed.take() {
                events.push(event("statechange", previous.clone(), point, button.clone(), false));
                if click {
                    events.push(event("click", previous, point, button.clone(), false));
                }
            }
            if let Some(current) = &pressed {
                events.push(event(
                    "statechange",
                    current.clone(),
                    point,
                    button.clone(),
                    true,
                ));
            }
            self.pressed = pressed;
        }
        events
    }
}
