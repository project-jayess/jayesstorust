import { isUnionType } from "../semantic/value-types.js";
import { emitCompletionValue } from "./emit-completion-value.js";
import { convertValue, matchUnion } from "./emit-union.js";

export function emitGeneratorDelegatedValue(source, sourceType, result, shapes) {
  if (isUnionType(sourceType)) return matchUnion(source, sourceType, "delegate", (value, member) =>
    emitGeneratorDelegatedValue(value, member, result, shapes));
  if (sourceType?.kind !== "iterator") return convertValue(`{ let _ = ${source}; () }`, "null", result);
  return `{
    let delegate = ${source};
    let value = ${emitCompletionValue("delegate.borrow().completion", result, shapes)};
    value
  }`;
}
