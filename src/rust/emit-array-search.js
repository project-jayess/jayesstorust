import { iterationPlan } from "../semantic/check-iteration.js";
import { isUnionType } from "../semantic/value-types.js";
import { emitEquality } from "./emit-nullable.js";
import { matchUnion } from "./emit-union.js";
import { emitValueIterator } from "./emit-value-iterator.js";

function firstMatch(source, type, needleType) {
  const { iteration, element } = iterationPlan("of", type);
  const items = type.kind === "vector" ? `${source}.borrow().iter().cloned()`
    : emitValueIterator(source, iteration, element);
  const equal = emitEquality("item", "needle.clone()", element, needleType);
  return `{ let index = (${items}).position(|item| ${equal}); index }`;
}

export function emitArraySearch(operation, [source, needle], [sourceType, needleType]) {
  const find = (code, type) => firstMatch(code, type, needleType);
  const position = isUnionType(sourceType) ? matchUnion("items", sourceType, "selected", find) : find("items", sourceType);
  const result = operation === "array.includes" ? `${position}.is_some()`
    : `${position}.map_or(-1.0_f64, |index| index as f64)`;
  return `{ let items = ${source}; let needle = ${needle}; ${result} }`;
}
