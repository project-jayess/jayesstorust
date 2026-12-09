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

export function emitBoundMethod(method, receiver, type) {
  const names = type.parameters.map((_, index) => `_jayess_arg_${index}`);
  const params = type.parameters.map((value, index) => `${names[index]}: ${rustType(value)}`);
  const args = ["_jayess_receiver.clone()", ...names];
  const invoke = `${method.rustPath}(${args.join(", ")})`;
  const closure = `move |${params.join(", ")}| ${invoke}`;
  return `{ let _jayess_receiver = ${receiver}; std::rc::Rc::new(${closure}) as ${rustType(type)} }`;
}
