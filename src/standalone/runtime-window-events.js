export const runtimeWindowEvents = `
use crate::jayess_window_event::Event as WindowEvent;

fn window_event_value(event: &WindowEvent) -> V {
    let event = event.borrow();
    let text = |value: &Option<Rc<str>>| value.clone().map_or(V::Null, V::Text);
    let number = |value: Option<f64>| value.map_or(V::Null, V::Number);
    V::record(vec![
        ("type", V::Text(event.0.clone())), ("width", number(event.1)), ("height", number(event.2)),
        ("scaleFactor", number(event.3)), ("x", number(event.4)), ("y", number(event.5)),
        ("key", text(&event.6)), ("button", text(&event.7)), ("text", text(&event.8)),
        ("deltaX", number(event.9)), ("deltaY", number(event.10)), ("deltaMode", text(&event.11)),
        ("ctrlKey", V::Bool(event.12)), ("shiftKey", V::Bool(event.13)),
        ("altKey", V::Bool(event.14)), ("metaKey", V::Bool(event.15)), ("isComposing", V::Bool(event.16)),
    ])
}

fn desktop_windowEvent_value(event: Option<WindowEvent>) -> V {
    event.as_ref().map_or(V::Null, window_event_value)
}
fn desktop_windowEvents_value(events: Rc<Vec<WindowEvent>>) -> V {
    V::sequence(events.iter().map(window_event_value).collect())
}

fn desktop_presentationStats_value(value: Rc<RefCell<(f64, f64)>>) -> V {
    let (frames, cached) = *value.borrow();
    desktop_number_record(["frames", "cachedPresents"], [frames, cached])
}
`;
