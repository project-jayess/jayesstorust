import { iterationPlan } from "../semantic/check-iteration.js";
import { isUnionType } from "../semantic/value-types.js";
import { convertValue, matchUnion } from "./emit-union.js";
import { emitValueIterator } from "./emit-value-iterator.js";
import { rustType } from "./value-types.js";

export function appendArray(source, type, outputType, range = "") {
  const append = (value, member) => {
    const { iteration, element } = iterationPlan("of", member);
    if (iteration.types?.length === 0) return "{}";
    const items = member.kind === "vector" ? `${value}.borrow().iter().cloned()`
      : emitValueIterator(value, iteration, element);
    const converted = convertValue("item", element, outputType);
    return `{ output.extend((${items})${range}.map(|item| ${converted})); }`;
  };
  return isUnionType(type) ? matchUnion(source, type, "selected", append) : append(source, type);
}

export function emitArraySnapshot(source, type, element) {
  return `{ let mut output = Vec::<${rustType(element)}>::new();
    ${appendArray(source, type, element)}; output }`;
}
