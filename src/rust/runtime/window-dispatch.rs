use crate::jayess_window::{poll_events, WindowHandle};
use crate::jayess_window_event::Event;
use std::rc::Rc;

pub(crate) fn dispatch_events(handle: WindowHandle, callback: Rc<dyn Fn(Event)>) -> Rc<Vec<Event>> {
    let queued = poll_events(handle);
    let events = coalesce(&queued);
    for event in &events {
        callback(event.clone());
    }
    Rc::new(events)
}

pub(crate) fn coalesce(queued: &[Event]) -> Vec<Event> {
    let mut last_move = None;
    let mut last_resize = None;
    for (index, event) in queued.iter().enumerate() {
        match event.borrow().0.as_ref() {
            "mouseMove" => last_move = Some(index),
            "resize" => last_resize = Some(index),
            _ => {}
        }
    }
    queued
        .iter()
        .enumerate()
        .filter_map(|(index, event)| {
            let keep = match event.borrow().0.as_ref() {
                "mouseMove" => last_move == Some(index),
                "resize" => last_resize == Some(index),
                _ => true,
            };
            keep.then(|| event.clone())
        })
        .collect()
}
