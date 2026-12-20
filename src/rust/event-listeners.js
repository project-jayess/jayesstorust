export const eventListeners = `
fn take_event_listeners<T: Clone>(
    listeners: &mut Vec<(std::rc::Rc<str>, T, bool)>, name: &str,
) -> Vec<T> {
    let mut callbacks = Vec::new();
    listeners.retain(|(event, callback, once)| {
        if event.as_ref() != name { return true; }
        callbacks.push(callback.clone());
        !once
    });
    callbacks
}

fn remove_event_listeners<T>(
    listeners: &mut Vec<(std::rc::Rc<str>, T, bool)>, name: &str, callback: &T, same: impl Fn(&T, &T) -> bool,
) -> usize {
    let before = listeners.len();
    listeners.retain(|(event, handler, _)| event.as_ref() != name || !same(handler, callback));
    before - listeners.len()
}
`;
