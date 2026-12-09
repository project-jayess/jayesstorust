import { httpHandlerParameters } from "../stdlib/http-handler.js";
import { emitAsyncWait, emitLocalAwait } from "./emit-async-task.js";
import { convertValue } from "./emit-union.js";
import { httpDispatchFutureType, httpDispatchHandlerType, httpHandlerType } from "./value-types.js";

function handlerCall(signature) {
  const args = ["request", "response"].map((name, index) =>
    convertValue(name, httpHandlerParameters[index], signature.parameters[index]));
  return `handler(${args.join(", ")})`;
}

export function normalizeHttpHandler(value, signature, operation) {
  const call = handlerCall(signature);
  const invoke = signature.result?.kind === "asyncTask" ? emitAsyncWait(call, operation) : call;
  return `{
    let handler = ${value};
    std::rc::Rc::new(move |request, response| { let _ = ${invoke}; }) as ${httpHandlerType}
  }`;
}

export function normalizeHttpDispatchHandler(value, signature) {
  const call = handlerCall(signature);
  const invoke = signature.result?.kind === "asyncTask" ? emitLocalAwait(call, "http.dispatch") : call;
  return `{
    let handler = ${value};
    std::rc::Rc::new(move |request, response| -> ${httpDispatchFutureType} {
      let handler = handler.clone();
      Box::pin(async move { let _ = ${invoke}; })
    }) as ${httpDispatchHandlerType}
  }`;
}
