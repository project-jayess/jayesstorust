import { isShapedCompletion } from "../semantic/completion-values.js";
import { isNullableType, isUnionType, valueAlternatives } from "../semantic/value-types.js";
import { convertValue, matchUnion } from "./emit-union.js";
import { quotedString, rustType } from "./value-types.js";

const scalars = new Map([
  ["number", ["Number(value)", "*value"]],
  ["boolean", ["Boolean(value)", "*value"]],
  ["string", ["Text(value)", "std::rc::Rc::<str>::from(value.as_str())"]],
  ["bytes", ["Bytes(value)", "value.clone()"]],
]);

export function emitCompletionValue(storage, type, shapes = valueAlternatives(type)) {
  return decodeIteratorPayload(`&*${storage}.borrow()`, type, shapes);
}

export function decodeIteratorPayload(value, type, shapes = valueAlternatives(type)) {
  const absent = convertValue("()", "null", type);
  const arms = shapes.filter((member) => member !== "null").map((member) => {
    const scalar = scalars.get(member);
    if (scalar) {
      const [variant, value] = scalar;
      return `crate::JayessCompletion::${variant} => ${convertValue(value, member, type)},`;
    }
    return `crate::JayessCompletion::Shaped(tag, value) if *tag == ${completionShape(member)} =>
      value.downcast_ref::<${rustType(member)}>()
        .map(|item| ${convertValue("item.clone()", member, type)}).unwrap_or(${absent}),`;
  });
  return `match ${value} { ${arms.join(" ")} _ => ${absent} }`;
}

const completionShape = (type) => quotedString(JSON.stringify(type));

export function encodeIteratorPayload(value, type) {
  if (isNullableType(type)) return `match ${value} {
    Some(item) => ${encodeIteratorPayload("item", type.inner)},
    None => crate::JayessCompletion::Null,
  }`;
  if (isUnionType(type)) return matchUnion(value, type, "item", encodeIteratorPayload);
  if (type === "number") return `crate::JayessCompletion::Number(${value})`;
  if (type === "boolean") return `crate::JayessCompletion::Boolean(${value})`;
  if (type === "string") return `crate::JayessCompletion::Text((${value}).to_string())`;
  if (type === "bytes") return `crate::JayessCompletion::Bytes(${value})`;
  if (isShapedCompletion(type)) {
    return `crate::JayessCompletion::Shaped(${completionShape(type)}, std::rc::Rc::new(${value}))`;
  }
  return `{ let _ = ${value}; crate::JayessCompletion::Null }`;
}
