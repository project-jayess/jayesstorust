import { functionType } from "../semantic/value-types.js";
import { rustType } from "./value-types.js";

export function emitCallableAccessor(fn) {
  const type = rustType(functionType(fn.argumentTypes, fn.returnType, false, fn.throws, fn.variadic));
  return `pub(crate) fn ${fn.rustName}_value() -> ${type} {
    std::thread_local! {
        static CALLABLE: ${type} = std::rc::Rc::new(${fn.rustName});
    }
    CALLABLE.with(|value| value.clone())
}`;
}
