import { arrayType, isAggregateType, isNullableType, isUnionType, recordType, sameType, valueAlternatives } from "./value-types.js";
import { recordConstructionLayout } from "./record-construction-layout.js";
import { spreadLiteralLayout } from "./spread-literal-layout.js";

// An evidence-only field keeps its position without supplying a value type.
const unresolvedField = Object.freeze({ kind: "unresolvedField" });

export function inferValueType(type) {
  if (type === unresolvedField) return undefined;
  if ((isNullableType(type) || isUnionType(type)) && valueAlternatives(type).includes(unresolvedField)) {
    return undefined;
  }
  return type;
}

export function hasUnresolvedShape(type) {
  return valueAlternatives(type).some((member) => member === undefined || member === unresolvedField ||
    (isAggregateType(member) && member.fields.some(([, field]) => hasUnresolvedShape(field))));
}

export function mergeAggregateEvidence(shapes) {
  let result = shapes[0];
  for (const shape of shapes.slice(1)) {
    result = mergeKnownFields(result, shape);
    if (result === undefined) break;
  }
  return result;
}

export function mergeConditionalAggregateEvidence(left, right) {
  if (!isAggregateType(left) || !isAggregateType(right)) return undefined;
  if (!hasUnresolvedShape(left) && !hasUnresolvedShape(right)) return undefined;
  return mergeKnownFields(left, right);
}

function mergeKnownFields(left, right) {
  if (left === unresolvedField) return right;
  if (right === unresolvedField || sameType(left, right)) return left;
  if (!isAggregateType(left) || left.kind !== right?.kind || left.sparse !== right.sparse ||
      left.fields.length !== right.fields.length) return undefined;

  const fields = [];
  for (const [index, [key, type]] of left.fields.entries()) {
    const [otherKey, otherType] = right.fields[index];
    if (key !== otherKey) return undefined;
    const merged = mergeKnownFields(type, otherType);
    if (merged === undefined) return undefined;
    fields.push([key, merged]);
  }
  return { ...left, fields };
}

export function inferAggregateShape(node, infer, partial) {
  const read = partial ? (child) => infer(child) ?? unresolvedField : infer;
  if (node.kind === "spreadArray") return spreadLiteralLayout(node, read)?.type;
  if (node.kind === "recordConstruction") return recordConstructionLayout(node, read)?.type;
  if (node.kind === "array") {
    const types = node.elements.map(read);
    return types.includes(undefined) ? undefined : arrayType(types);
  }
  const fields = node.fields.map(({ key, value }) => [key.name, read(value)]);
  return fields.some(([, type]) => type === undefined) ? undefined : recordType(fields);
}
