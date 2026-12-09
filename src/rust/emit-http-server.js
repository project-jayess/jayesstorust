import { emitDeferredLocalTask } from "./emit-async-task.js";
import { emitThrow } from "./emit-exceptions.js";
import { emitHttpDispatch } from "./emit-http-dispatch.js";
import { emitHttpServerOptions } from "./emit-http-server-options.js";
import { normalizeHttpDispatchHandler } from "./emit-http-handler.js";

export function emitHttpServer(operation, [first, second], types) {
  const fail = (reason) => emitThrow(`format!("${operation}: {}", ${reason})`);
  const checked = (call) => `(${call}).unwrap_or_else(|error| { ${fail("error")} })`;
  if (operation === "http.createServer") {
    const { setup, bind } = emitHttpServerOptions(second, types[1], checked, fail);
    return `{
      let handler = ${first};
      ${setup}
      if host.is_empty() || port.fract() != 0.0 || !(0.0..=65535.0).contains(&port) {
        ${fail('"expected a host and a whole port in range"')}
      }
      if max_body.fract() != 0.0 || max_body < 0.0 || max_body >= usize::MAX as f64 {
        ${fail('"expected a nonnegative whole body size in range"')}
      }
      let server = ${bind};
      let callback = ${normalizeHttpDispatchHandler("handler", types[0])};
      std::rc::Rc::new(std::cell::RefCell::new(Some((server, callback, max_body as usize))))
    }`;
  }
  if (operation === "http.close") return `{ let server = ${first}; server.borrow_mut().take(); }`;
  if (operation === "http.state") return `{
    let handle = ${first};
    let listening = handle.borrow().is_some();
    std::rc::Rc::<str>::from(if listening { "listening" } else { "closed" })
  }`;
  const open = (handle) => `let state = ${handle}.borrow();
    let Some((server, callback, max_body)) = state.as_ref() else { ${fail('"server is closed"')} };`;
  if (operation === "http.localPort") return `{ let handle = ${first}; ${open("handle")}
    let address = server.server_addr().to_ip().unwrap_or_else(|| { ${fail('"expected a TCP server"')} });
    f64::from(address.port())
  }`;
  return emitDeferredLocalTask([first], ([server]) => emitHttpDispatch(open(server), checked, fail));
}
