import { isNullableType, isUnionType } from "../semantic/value-types.js";
import { matchUnion } from "./emit-union.js";

export function scalarString(value, type) {
  if (type === "null") return `{ let _ = ${value}; "null".to_string() }`;
  if (isNullableType(type)) {
    return `(match ${value} { Some(_jayess_some) => ${scalarString("_jayess_some", type.inner)}, None => "null".to_string() })`;
  }
  if (isUnionType(type)) return matchUnion(value, type, "_jayess_scalar", scalarString);
  return `(${value}).to_string()`;
}
