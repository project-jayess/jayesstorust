import { isAggregateType, isFunctionType, isNativeHandleType, isNullableType, isUnionType } from "../semantic/value-types.js";
import { matchUnion } from "./emit-union.js";

export function truthTest(type, code) {
  if (["vector", "dictionary"].includes(type?.kind)) return `(!(${code}).borrow().is_empty())`;
  if (type?.kind === "sequence") return `(!(${code}).is_empty())`;
  if (isNullableType(type)) return `(match ${code} { Some(value) => ${truthTest(type.inner, "value")}, None => false })`;
  if (isUnionType(type)) return matchUnion(code, type, "_jayess_truth", (value, member) => truthTest(member, value));
  if (type === "boolean") return code;
  if (type === "string" || type === "markup") return `(!${code}.is_empty())`;
  if (type === "null" || isFunctionType(type) || isNativeHandleType(type)) return `{ let _ = &${code}; ${type !== "null"} }`;
  if (type.sparse && type.fields.length) {
    const slots = type.fields.map((_, index) => `object.${index}.is_some()`).join(" || ");
    return `{ let value = ${code}; let object = value.borrow(); ${slots} }`;
  }
  if (isAggregateType(type)) return `{ let _ = &${code}; ${type.fields.length > 0} }`;
  return `(${code} != 0.0_f64)`;
}
