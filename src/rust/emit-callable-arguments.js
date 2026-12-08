import { callableArgumentType } from "../semantic/variadic-signature.js";
import { convertValue } from "./emit-union.js";
import { hasRuntimeSpread } from "../semantic/call-argument-spread.js";

export function emitCallableArguments(args, type, emit) {
  const values = args.map((arg, index) => {
    const value = emit(arg, false);
    return arg.minimumCount === undefined ? convertValue(value, arg.type, callableArgumentType(type, index)) : value;
  });
  if (!type.variadic) return values.join(", ");

  const fixed = type.parameters.length - 1;
  const prefix = values.slice(0, fixed);
  for (let index = prefix.length; index < fixed; index++) {
    prefix.push(convertValue("()", "null", type.parameters[index]));
  }
  const tail = values.slice(fixed);
  const packed = hasRuntimeSpread(args) ? packRuntimeSpread(args.slice(fixed), tail) : `vec![${tail.join(", ")}]`;
  const rest = `std::rc::Rc::new(std::cell::RefCell::new(${packed}))`;
  return [...prefix, rest].join(", ");
}

function packRuntimeSpread(args, values) {
  const steps = args.map((arg, index) =>
    `items.${arg.minimumCount === undefined ? "push" : "extend"}(${values[index]});`);
  return `{ let mut items = Vec::new(); ${steps.join(" ")} items }`;
}
