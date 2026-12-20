use crate::jayess_window::WindowHandle;
use crate::jayess_window_dispatch::coalesce;
use crate::jayess_window_event::Event;
pub(crate) use crate::jayess_window_frame_schedule::request_frame;
use crate::jayess_window_loop::pump;
use crate::jayess_window_renderer as renderer;
use std::{
    rc::Rc,
    time::{Duration, Instant},
};

type Listener = Rc<dyn Fn(Event, WindowHandle)>;

#[derive(Default)]
pub(crate) struct Callbacks {
    listeners: Vec<(Rc<str>, Listener)>,
    dispatching: bool,
}

impl Callbacks {
    pub(crate) fn has_listeners(&self) -> bool {
        !self.listeners.is_empty()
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

struct DispatchGuard<'a>(&'a WindowHandle);

impl Drop for DispatchGuard<'_> {
    fn drop(&mut self) {
        let mut state = self.0.borrow_mut();
        state.frames.release_ready();
        state.callbacks.dispatching = false;
    }
}

pub(crate) fn dispatch_registered(handle: WindowHandle) -> Rc<Vec<Event>> {
    if handle.borrow().callbacks.dispatching {
        return Rc::new(Vec::new());
    }
    pump(&handle, Duration::ZERO);
    dispatch_pending(&handle, true)
}

pub(crate) fn dispatch_pending(handle: &WindowHandle, force_frames: bool) -> Rc<Vec<Event>> {
    let (events, listeners, frame, _guard) = {
        let mut state = handle.borrow_mut();
        if state.callbacks.dispatching {
            return Rc::new(Vec::new());
        }
        state.callbacks.dispatching = true;
        let events = state.events.drain(..).collect::<Vec<_>>();
        let now = Instant::now();
        let frame = !state.closing && (state.frames.pending() || renderer::active(&state))
            && (force_frames || state.frame_clock.wait(now).is_zero());
        if frame {
            state.frames.stage();
            state.frame_clock.tick(now);
        }
        (
            coalesce(&events),
            state.callbacks.listeners.clone(),
            frame.then_some(now),
            DispatchGuard(handle),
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
    if let Some(now) = frame { renderer::draw(handle, now); }
    loop {
        let callback = {
            let mut state = handle.borrow_mut();
            if state.closing {
                None
            } else {
                state.frames.next()
            }
        };
        let Some(callback) = callback else { break };
        callback(handle.clone());
    }
    Rc::new(events)
}
