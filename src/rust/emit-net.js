import { emitDeferredTask } from "./emit-async-task.js";
import { emitBytesValue } from "./emit-byte-ranges.js";
import { emitThrow } from "./emit-exceptions.js";
import { emitNetAddress, emitTcpConnect } from "./emit-net-connect.js";
import { emitCancellableSocket } from "./emit-net-cancellation.js";
import { emitTcpConnectTask } from "./emit-net-connect-task.js";
import { emitNetListen, socketHandle as handle } from "./emit-net-listener.js";

export function emitNet(operation, args, types) {
  if (operation.startsWith("deferred.")) {
    const name = operation.slice("deferred.net.".length, -4);
    return emitDeferredTask(args, (values) => emitSocketOperation(name, values, types));
  }
  return emitSocketOperation(operation.slice("net.".length), args, types);
}

function emitSocketOperation(name, args, types) {
  const [first, second, third] = args;
  const fail = (reason) => emitThrow(`format!("net.${name}: {}", ${reason})`);
  const checked = (call) => `(${call}).unwrap_or_else(|error| { ${fail("error")} })`;
  const open = `let handle = ${first}; let mut state = handle.borrow_mut();
    let Some(socket) = state.as_mut() else { ${fail('"handle already closed"')} };`;
  const endpoint = types[0] === "tcpCallbackListener" ? "socket.0" : "socket";
  if (name === "listen") return emitNetListen(args, types, checked, fail);
  if (name === "connect") return handle(checked(emitTcpConnect([first, second, third], fail)));
  if (name.startsWith("connectWith")) return handle(checked(emitTcpConnectTask(name, args, fail)));
  if (name === "bind") return `{ ${emitNetAddress(first, second, fail)}
    ${handle(checked("std::net::TcpListener::bind(address)"))} }`;
  if (name === "close") return types[0] === "tcpCallbackListener" ? `crate::jayess_listener_close(${first})`
    : `{ let handle = ${first}; handle.borrow_mut().take(); }`;
  if (name === "accept") return `{ ${open} ${handle(`${checked(`${endpoint}.accept()`)}.0`)} }`;
  if (name === "dispatch") return `{
    let (accepted, callback) = { ${open} (${checked("socket.0.accept()")}.0, socket.1.clone()) };
    callback(${handle("accepted")});
  }`;
  if (name === "readWithCancellation" || name === "writeWithCancellation") {
    return emitCancellableSocket(name, open, second, third, checked, fail);
  }
  if (name === "read") return `{ ${open}
    let mut bytes = vec![0_u8; 8192];
    let count = ${checked("std::io::Read::read(socket, &mut bytes)")};
    if count == 0 { None } else {
      bytes.truncate(count);
      Some(${emitBytesValue("bytes")})
    }
  }`;
  if (name === "write") return `{ ${open} let bytes = ${second};
    ${checked("std::io::Write::write_all(socket, &bytes.borrow())")}; }`;
  const addressOperation = name.startsWith("local") ? "local_addr" : "peer_addr";
  const value = name.endsWith("Port") ? "f64::from(address.port())" : "std::rc::Rc::<str>::from(address.ip().to_string())";
  return `{ ${open} let address = ${checked(`${endpoint}.${addressOperation}()`)}; ${value} }`;
}
