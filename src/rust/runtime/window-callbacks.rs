use crate::jayess_window::WindowHandle;
use crate::jayess_window_dispatch::coalesce;
use crate::jayess_window_event::Event;
use crate::jayess_window_loop::pump;
use std::{cell::Cell, rc::Rc, time::Duration};

type Listener = Rc<dyn Fn(Event, WindowHandle)>;
type Frame = Rc<dyn Fn(WindowHandle)>;

#[derive(Default)]
pub(crate) struct Callbacks {
    listeners: Vec<(Rc<str>, Listener)>,
    pub(crate) frames: Vec<Frame>,
    dispatching: Rc<Cell<bool>>,
}

impl Callbacks {
    pub(crate) fn has_work(&self) -> bool {
        !self.listeners.is_empty() || !self.frames.is_empty()
    }
}

pub(crate) fn add_listener(handle: WindowHandle, name: Rc<str>, callback: Listener) -> Listener {
    handle
        .borrow_mut()
        .callbacks
        .listeners
        .push((name, callback.clone()));
    callback
}

pub(crate) fn remove_listener(handle: WindowHandle, name: Rc<str>, callback: Listener) -> f64 {
    let mut state = handle.borrow_mut();
    let listeners = &mut state.callbacks.listeners;
    let before = listeners.len();
    listeners.retain(|(event, registered)| event != &name || !Rc::ptr_eq(registered, &callback));
    (before - listeners.len()) as f64
}

pub(crate) fn request_frame(handle: WindowHandle, callback: Frame) {
    let mut state = handle.borrow_mut();
    if !state.closing {
        state.callbacks.frames.push(callback);
    }
}

struct DispatchGuard(Rc<Cell<bool>>);

impl Drop for DispatchGuard {
    fn drop(&mut self) {
        self.0.set(false);
    }
}

pub(crate) fn dispatch_registered(handle: WindowHandle) -> Rc<Vec<Event>> {
    if handle.borrow().callbacks.dispatching.get() {
        return Rc::new(Vec::new());
    }
    pump(&handle, Duration::ZERO);
    dispatch_pending(&handle)
}

pub(crate) fn dispatch_pending(handle: &WindowHandle) -> Rc<Vec<Event>> {
    let (events, listeners, frames, _guard) = {
        let mut state = handle.borrow_mut();
        if state.callbacks.dispatching.replace(true) {
            return Rc::new(Vec::new());
        }
        let guard = DispatchGuard(state.callbacks.dispatching.clone());
        let events = state.events.drain(..).collect::<Vec<_>>();
        let frames = std::mem::take(&mut state.callbacks.frames);
        (
            coalesce(&events),
            state.callbacks.listeners.clone(),
            frames,
            guard,
        )
    };
    for event in &events {
        let name = event.borrow().0.clone();
        for (registered, callback) in &listeners {
            if *registered == name {
                callback(event.clone(), handle.clone());
            }
        }
    }
    for callback in frames {
        if handle.borrow().closing {
            break;
        }
        callback(handle.clone());
    }
    Rc::new(events)
}
