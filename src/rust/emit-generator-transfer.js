import { isShapedCompletion } from "../semantic/completion-values.js";
import { isNullableType, isUnionType } from "../semantic/value-types.js";
import { matchUnion } from "./emit-union.js";
import { quotedString } from "./value-types.js";

const marker = '"jayess:generator-transfer"';

export function emitGeneratorReturn(value, type) {
  return emitGeneratorCompletion(completionValue(value, type));
}

export function emitGeneratorCompletion(value) {
  return `std::panic::resume_unwind(Box::new(crate::JayessReturnSignal::new(${value})));`;
}

export function generatorReturnValue(payload) {
  return `${payload}.downcast_ref::<crate::JayessReturnSignal>().map(|signal| signal.take())`;
}

function completionValue(value, type) {
  if (isNullableType(type)) return `match ${value} {
    Some(item) => ${completionValue("item", type.inner)},
    None => crate::JayessCompletion::Null,
  }`;
  if (isUnionType(type)) return matchUnion(value, type, "item", completionValue);
  if (type === "number") return `crate::JayessCompletion::Number(${value})`;
  if (type === "boolean") return `crate::JayessCompletion::Boolean(${value})`;
  if (type === "string") return `crate::JayessCompletion::Text((${value}).to_string())`;
  if (type === "bytes") return `crate::JayessCompletion::Bytes(${value})`;
  if (isShapedCompletion(type)) {
    return `crate::JayessCompletion::Shaped(${completionShape(type)}, std::rc::Rc::new(${value}))`;
  }
  return `{ let _ = ${value}; crate::JayessCompletion::Null }`;
}

export const completionShape = (type) => quotedString(JSON.stringify(type));

export function emitGeneratorTransfer({ target, breaking }) {
  return `std::panic::resume_unwind(Box::new((${marker}, ${target}_usize, ${breaking})));`;
}

export function emitGeneratorPull(target, value = "item") {
  return `match std::panic::catch_unwind(std::panic::AssertUnwindSafe(|| active.borrow_mut().next())) {
    Ok(Some(item)) => return Some(${value}),
    Ok(None) => {},
    Err(payload) => match payload.downcast_ref::<(&'static str, usize, bool)>() {
      Some(&(${marker}, ${target}, true)) => return None,
      Some(&(${marker}, ${target}, false)) => {},
      _ => std::panic::resume_unwind(payload),
    },
  }`;
}

