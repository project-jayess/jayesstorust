import { canAssign, isNullableType, isUnionType, nullable, sameType } from "./value-types.js";
import { nativeRecordFields } from "./native-record-fields.js";

export function nativeContainerArgument(actual, expected) {
  const optional = isNullableType(actual);
  const source = optional ? actual.inner : actual;
  const target = isNullableType(expected) ? expected.inner : expected;
  if (!["array", "record", "sequence", "dictionary"].includes(target?.kind) || (optional && !isNullableType(expected))) return undefined;
  const compatible = (type, expected) => sameType(type, expected)
    || (isNullableType(expected) && canAssign(type, expected))
    || Boolean(nativeContainerArgument(type, expected));
  const itemsMatch = (type) => compatible(type, target.element);
  const matches = isUnionType(source) ? source.members.every((type) => compatible(type, target))
    : matchingContainer(source, target, compatible, itemsMatch);
  return matches ? { source, optional, kind: target.kind, element: target.element, type: optional ? nullable(target) : target } : undefined;
}

function matchingContainer(source, target, compatible, itemsMatch) {
  if (target.kind === "record") {
    return !sameType(source, target) && nativeRecordFields(source, target)?.every(({ type, expected }) => compatible(type, expected));
  }
  if (target.kind === "array") {
    return source?.kind === "array" && !sameType(source, target) && source.fields.length === target.fields.length
      && source.fields.every(([, field], index) => compatible(field, target.fields[index][1]));
  }
  return target.kind === "dictionary" ? dictionaryMatches(source, target, itemsMatch)
    : sequenceMatches(source, target, itemsMatch);
}

function dictionaryMatches(source, target, itemsMatch) {
  if (source?.kind === "record") return !source.sparse && source.fields.every(([, type]) => itemsMatch(type));
  return source?.kind === "dictionary" && !sameType(source.element, target.element) && itemsMatch(source.element);
}

function sequenceMatches(source, target, itemsMatch) {
  if (source?.kind === "array") return source.fields.every(([, type]) => itemsMatch(type));
  return (source?.kind === "vector" || (source?.kind === "sequence" && !sameType(source.element, target.element)))
    && itemsMatch(source.element);
}
