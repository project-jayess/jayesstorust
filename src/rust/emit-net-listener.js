import { emitAsyncWait } from "./emit-async-task.js";
import { emitNetAddress } from "./emit-net-connect.js";
import { convertValue } from "./emit-union.js";
import { listenerCallbackType } from "./value-types.js";
import { tcpSocket } from "../stdlib/net-listener.js";
import { readField } from "./emit-object.js";

export const socketHandle = (socket) => `std::rc::Rc::new(std::cell::RefCell::new(Some(${socket})))`;

export function emitNetListen([host, port, handler, options], types, checked, fail) {
  const signature = types[2];
  const index = types[3]?.fields.findIndex(([key]) => key === "scheduled") ?? -1;
  const option = index < 0
    ? options === undefined ? "" : `let _ = ${options};`
    : `let scheduled = ${readField(options, { index, type: "boolean" })};`;
  const argument = convertValue("socket", tcpSocket, signature.parameters[0]);
  const call = `handler(${argument})`;
  const invoke = signature.result?.kind === "asyncTask" ? emitAsyncWait(call, "net.dispatch") : call;
  return `{
    let host_arg = ${host}; let port_arg = ${port}; let handler = ${handler};
    ${option}
    ${emitNetAddress("host_arg", "port_arg", fail)}
    let listener = ${checked("std::net::TcpListener::bind(address)")};
    let callback: ${listenerCallbackType} =
      std::rc::Rc::new(move |socket| { let _ = ${invoke}; });
    let handle = ${socketHandle("(listener, callback, None)")};
    ${index < 0 ? "" : "if scheduled { crate::jayess_listener_schedule(&handle); }"}
    handle
  }`;
}
