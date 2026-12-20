import { join } from "jayess:array";
import { eventListeners } from "../rust/event-listeners.js";
import { runtimeEventShape } from "./runtime-event-shape.js";

export function runtimeEvents() {
  return join([eventListeners, runtimeEventShape(), `
struct EventEmitter {
    payload: Vec<EventShape>,
    listeners: RefCell<Vec<(Rc<str>, Callable, bool)>>,
}

impl NativeOwner for EventEmitter {
    fn enqueue_owners(&self, pending: &mut Vec<Owner>) {
        pending.extend(self.listeners.borrow().iter().filter_map(|(_, listener, _)| listener.owner()));
    }
}

fn event_emitter(value: &V) -> Rc<EventEmitter> { native_payload(value, "eventEmitter") }

pub fn events_create(args: Vec<V>) -> V {
    let payload = args.iter().map(EventShape::snapshot).collect();
    V::retained_native("eventEmitter", EventEmitter { payload, listeners: RefCell::new(Vec::new()) })
}

fn event_register(args: &[V], once: bool) -> V {
    let handle = &args[0];
    let emitter = event_emitter(handle);
    let V::Callable(listener) = &args[2] else { fault("Expected an event listener"); };
    if !listener.accepts(emitter.payload.len()) { fault("Event listener arity must match the emitter payload"); }
    check_write(handle, &args[2]);
    emitter.listeners.borrow_mut().push((Rc::from(text(&args[1])), listener.clone(), once));
    handle.clone()
}

pub fn events_on(args: Vec<V>) -> V { event_register(&args, false) }
pub fn events_once(args: Vec<V>) -> V { event_register(&args, true) }

pub fn events_off(args: Vec<V>) -> V {
    let emitter = event_emitter(&args[0]);
    let V::Callable(listener) = &args[2] else { fault("Expected an event listener"); };
    let removed = remove_event_listeners(&mut emitter.listeners.borrow_mut(), text(&args[1]), listener, Callable::equal);
    V::Number(removed as f64)
}

pub fn events_listenerCount(args: Vec<V>) -> V {
    let name = text(&args[1]);
    let count = event_emitter(&args[0]).listeners.borrow().iter().filter(|(key, _, _)| key.as_ref() == name).count();
    V::Number(count as f64)
}

pub fn events_emit(args: Vec<V>) -> V {
    let emitter = event_emitter(&args[0]);
    let name = text(&args[1]);
    let values = &args[2..];
    if values.len() != emitter.payload.len() || !emitter.payload.iter().zip(values).all(|(shape, value)| shape.accepts(value)) {
        fault("Event payload must match the emitter argument shapes");
    }
    let callbacks = take_event_listeners(&mut emitter.listeners.borrow_mut(), name);
    for listener in &callbacks {
        if !matches!(listener.invoke(values.to_vec()), V::Null) { fault("Event listeners must return null"); }
    }
    V::Number(callbacks.len() as f64)
}
`], "");
}
