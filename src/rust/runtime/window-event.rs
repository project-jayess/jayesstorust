use std::{cell::RefCell, rc::Rc};
use winit::{
    event::{ElementState, MouseButton, WindowEvent},
    keyboard::{Key, NamedKey},
};

type Fields = (
    Rc<str>,
    Option<f64>,
    Option<f64>,
    Option<f64>,
    Option<f64>,
    Option<f64>,
    Option<Rc<str>>,
    Option<Rc<str>>,
    Option<Rc<str>>,
    Option<f64>,
    Option<f64>,
    Option<Rc<str>>,
    bool,
    bool,
    bool,
    bool,
    bool,
);
pub(crate) type Event = Rc<RefCell<Fields>>;

pub(crate) fn named(kind: &str) -> Event {
    Rc::new(RefCell::new((
        Rc::from(kind),
        None,
        None,
        None,
        None,
        None,
        None,
        None,
        None,
        None,
        None,
        None,
        false,
        false,
        false,
        false,
        false,
    )))
}

pub(crate) fn normalize(event: &WindowEvent, pointer: (f64, f64)) -> Option<Event> {
    let result = match event {
        WindowEvent::Resized(size) => {
            let item = named("resize");
            item.borrow_mut().1 = Some(f64::from(size.width));
            item.borrow_mut().2 = Some(f64::from(size.height));
            item
        }
        WindowEvent::ScaleFactorChanged { scale_factor, .. } => {
            let item = named("scaleFactor");
            item.borrow_mut().3 = Some(*scale_factor);
            item
        }
        WindowEvent::CursorMoved { position, .. } => {
            positioned("mouseMove", (position.x, position.y))
        }
        WindowEvent::MouseInput { state, button, .. } => {
            let kind = if *state == ElementState::Pressed {
                "mouseDown"
            } else {
                "mouseUp"
            };
            let item = positioned(kind, pointer);
            let name = match button {
                MouseButton::Left => "left",
                MouseButton::Right => "right",
                MouseButton::Middle => "middle",
                _ => "unknown",
            };
            item.borrow_mut().7 = Some(Rc::from(name));
            item
        }
        WindowEvent::KeyboardInput { event, .. } => {
            let kind = if event.state == ElementState::Pressed {
                "keyDown"
            } else {
                "keyUp"
            };
            let item = named(kind);
            item.borrow_mut().6 = Some(key_name(&event.logical_key));
            item
        }
        _ => return None,
    };
    Some(result)
}

fn positioned(kind: &str, (x, y): (f64, f64)) -> Event {
    let item = named(kind);
    item.borrow_mut().4 = Some(x);
    item.borrow_mut().5 = Some(y);
    item
}

fn key_name(key: &Key) -> Rc<str> {
    if let Key::Character(value) = key {
        return Rc::from(value.to_lowercase());
    }
    Rc::from(match key {
        Key::Named(NamedKey::Escape) => "escape",
        Key::Named(NamedKey::Enter) => "enter",
        Key::Named(NamedKey::Tab) => "tab",
        Key::Named(NamedKey::Space) => "space",
        Key::Named(NamedKey::Backspace) => "backspace",
        Key::Named(NamedKey::Delete) => "delete",
        Key::Named(NamedKey::Home) => "home",
        Key::Named(NamedKey::End) => "end",
        Key::Named(NamedKey::ArrowLeft) => "left",
        Key::Named(NamedKey::ArrowRight) => "right",
        Key::Named(NamedKey::ArrowUp) => "up",
        Key::Named(NamedKey::ArrowDown) => "down",
        Key::Named(NamedKey::Shift) => "shift",
        Key::Named(NamedKey::Control) => "control",
        Key::Named(NamedKey::Alt) => "alt",
        Key::Named(NamedKey::Super) => "meta",
        _ => "unknown",
    })
}
