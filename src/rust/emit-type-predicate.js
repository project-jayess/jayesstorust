import { isNullableType, isUnionType } from "../semantic/value-types.js";
import { matchUnion } from "./emit-union.js";

const valueTests = new Map([
  ["number.isFinite", "value.is_finite()"],
  ["number.isInteger", "value.is_finite() && value.fract() == 0.0"],
]);

export function emitTypePredicate(code, type, matches, operation) {
  if (isNullableType(type)) {
    const present = emitTypePredicate("value", type.inner, matches, operation);
    return `(match ${code} { Some(value) => ${present}, None => ${matches("null")} })`;
  }
  if (isUnionType(type)) {
    return matchUnion(code, type, "_jayess_test_variant", (value, member) => emitTypePredicate(value, member, matches, operation));
  }
  const outcome = matches(type);
  return outcome === undefined
    ? `{ let value = ${code}; ${valueTests.get(operation)} }`
    : `{ let _ = ${code}; ${outcome} }`;
}
