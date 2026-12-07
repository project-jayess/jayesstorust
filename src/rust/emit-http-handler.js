import { httpHandlerParameters } from "../stdlib/http-handler.js";
import { emitAsyncWait } from "./emit-async-task.js";
import { convertValue } from "./emit-union.js";
import { httpHandlerType } from "./value-types.js";

export function normalizeHttpHandler(value, signature, operation) {
  const args = ["request", "response"].map((name, index) =>
    convertValue(name, httpHandlerParameters[index], signature.parameters[index]));
  const call = `handler(${args.join(", ")})`;
  const invoke = signature.result?.kind === "asyncTask" ? emitAsyncWait(call, operation) : call;
  return `{
    let handler = ${value};
    std::rc::Rc::new(move |request, response| { let _ = ${invoke}; }) as ${httpHandlerType}
  }`;
}
