import { eventListeners } from "./event-listeners.js";

export function eventEmitterType(payload) {
  return `std::rc::Rc<std::cell::RefCell<Vec<(std::rc::Rc<str>, std::rc::Rc<dyn Fn(${payload.join(", ")})>, bool)>>>`;
}

export function emitEvents(operation, args, rustEmitterType) {
  if (operation === "events.create") {
    return `{ let _ = (${args.map((arg) => `${arg},`).join(" ")}); <${rustEmitterType}>::default() }`;
  }
  const [emitter, name, ...payload] = args;
  const callback = payload[0];
  const inputs = `let (emitter, name) = (${emitter}, ${name});`;
  const payloadNames = payload.map((_, index) => `event_arg_${index}`);
  switch (operation) {
    case "events.on":
    case "events.once":
      return `{ let (emitter, name, callback) = (${emitter}, ${name}, ${callback});
        emitter.borrow_mut().push((name, callback, ${operation === "events.once"}));
        emitter
      }`;
    case "events.off":
      return `{ let (emitter, name, callback) = (${emitter}, ${name}, ${callback});
        ${eventListeners}
        let removed = remove_event_listeners(&mut emitter.borrow_mut(), &name, &callback, std::rc::Rc::ptr_eq);
        removed as f64
      }`;
    case "events.listenerCount":
      return `{ ${inputs}
        let count = emitter.borrow().iter().filter(|(event, _, _)| event == &name).count();
        count as f64
      }`;
    case "events.emit":
      return `{ let (${["emitter", "name", ...payloadNames].join(", ")}) = (${args.join(", ")});
        ${eventListeners}
        let callbacks = take_event_listeners(&mut emitter.borrow_mut(), &name);
        for callback in &callbacks { callback(${payloadNames.map((arg) => `${arg}.clone()`).join(", ")}); }
        callbacks.len() as f64
      }`;
  }
}
