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
        let mut listeners = emitter.borrow_mut();
        let before = listeners.len();
        listeners.retain(|(event, handler, _)| event != &name || !std::rc::Rc::ptr_eq(handler, &callback));
        (before - listeners.len()) as f64
      }`;
    case "events.listenerCount":
      return `{ ${inputs}
        let count = emitter.borrow().iter().filter(|(event, _, _)| event == &name).count();
        count as f64
      }`;
    case "events.emit":
      return `{ let (${["emitter", "name", ...payloadNames].join(", ")}) = (${args.join(", ")});
        let callbacks = {
          let mut listeners = emitter.borrow_mut();
          let mut callbacks = Vec::new();
          listeners.retain(|(event, callback, once)| {
            if event != &name { return true; }
            callbacks.push(std::rc::Rc::clone(callback));
            !once
          });
          callbacks
        };
        for callback in &callbacks { callback(${payloadNames.map((arg) => `${arg}.clone()`).join(", ")}); }
        callbacks.len() as f64
      }`;
  }
}
