import { canAssign, containsClosure, valueAlternatives } from "../semantic/value-types.js";
import { convertValue, tryConvertValue } from "./emit-union.js";

export function checkedFieldWrite(value, actual, expected, store) {
  const wrongType = 'panic!("Jayess assignment value does not match the selected slot type")';
  if (containsClosure(expected) || !valueAlternatives(actual).some((type) => canAssign(type, expected))) {
    return wrongType;
  }
  if (canAssign(actual, expected)) return `{ ${store(convertValue(value, actual, expected))} }`;
  const convert = tryConvertValue(value, actual, expected);
  return `{ let matched = ${convert}.expect("Jayess assignment value does not match the selected slot type"); ${store("matched")} }`;
}
