use crate::jayess_window_event::{named, normalize, Event};
use std::{collections::VecDeque, rc::Rc};
use winit::{
    event::{ElementState, Ime, MouseScrollDelta, WindowEvent},
    keyboard::ModifiersState,
    platform::modifier_supplement::KeyEventExtModifierSupplement,
};

#[derive(Default)]
pub(crate) struct Input {
    pointer: (f64, f64),
    modifiers: ModifiersState,
    composing: bool,
}

impl Input {
    pub(crate) fn queue(&mut self, event: &WindowEvent, queue: &mut VecDeque<Event>) {
        let item = match event {
            WindowEvent::CursorMoved { position, .. } => {
                self.pointer = (position.x, position.y);
                normalize(event, self.pointer)
            }
            WindowEvent::CursorLeft { .. } => Some(named("mouseLeave")),
            WindowEvent::ModifiersChanged(modifiers) => {
                self.modifiers = modifiers.state();
                None
            }
            WindowEvent::Focused(false) => {
                self.modifiers = ModifiersState::empty();
                self.composing = false;
                Some(named("blur"))
            }
            WindowEvent::Ime(Ime::Preedit(text, _)) => {
                self.composing = !text.is_empty();
                None
            }
            WindowEvent::Ime(Ime::Disabled) => {
                self.composing = false;
                None
            }
            WindowEvent::Ime(Ime::Commit(text)) => {
                self.composing = false;
                committed(text)
            }
            WindowEvent::KeyboardInput {
                event: key,
                is_synthetic,
                ..
            } => {
                if let Some(item) = normalize(event, self.pointer) {
                    self.push(queue, item);
                }
                let shortcut = self.modifiers.super_key()
                    || (self.modifiers.control_key() && !self.modifiers.alt_key());
                if self.composing || shortcut || *is_synthetic || key.state != ElementState::Pressed
                {
                    return;
                }
                key.text_with_all_modifiers()
                    .or(key.text.as_deref())
                    .and_then(committed)
            }
            WindowEvent::MouseWheel { delta, .. } => Some(self.wheel(delta)),
            _ => normalize(event, self.pointer),
        };
        if let Some(item) = item {
            self.push(queue, item);
        }
    }

    fn push(&self, queue: &mut VecDeque<Event>, item: Event) {
        {
            let mut fields = item.borrow_mut();
            fields.12 = self.modifiers.control_key();
            fields.13 = self.modifiers.shift_key();
            fields.14 = self.modifiers.alt_key();
            fields.15 = self.modifiers.super_key();
            fields.16 = self.composing;
        }
        queue.push_back(item);
    }

    fn wheel(&self, delta: &MouseScrollDelta) -> Event {
        let (x, y, mode) = match delta {
            MouseScrollDelta::LineDelta(x, y) => (f64::from(*x), f64::from(*y), "line"),
            MouseScrollDelta::PixelDelta(position) => (position.x, position.y, "pixel"),
        };
        let item = named("wheel");
        {
            let mut fields = item.borrow_mut();
            fields.4 = Some(self.pointer.0);
            fields.5 = Some(self.pointer.1);
            fields.9 = Some(-x);
            fields.10 = Some(-y);
            fields.11 = Some(Rc::from(mode));
        }
        item
    }
}

fn committed(text: &str) -> Option<Event> {
    if text.is_empty()
        || text
            .chars()
            .any(|ch| ch.is_control() && !matches!(ch, '\r' | '\n' | '\t'))
    {
        return None;
    }
    let item = named("textInput");
    item.borrow_mut().8 = Some(Rc::from(text));
    Some(item)
}
