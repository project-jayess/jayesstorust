import { arrayType, isAggregateType, isNullableType, isUnionType, recordType, sameType, valueAlternatives } from "./value-types.js";
import { recordConstructionLayout } from "./record-construction-layout.js";
import { spreadLiteralLayout } from "./spread-literal-layout.js";
import { storedFields } from "../ast/aggregate-fields.js";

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
    (isAggregateType(member) && storedFields(member).some(([, field]) => hasUnresolvedShape(field))));
}

export function sameFixedLayout(left, right) {
  if (!isAggregateType(left) || left.kind !== right?.kind || left.sparse !== right.sparse ||
      left.classIdentity?.id !== right.classIdentity?.id || left.fields.length !== right.fields.length) return false;
  const fields = storedFields(left);
  const other = storedFields(right);
  return fields.length === other.length && fields.every(([key], index) => key === other[index][0]);
}

export function matchesKnownFields(actual, expected) {
  if (actual === unresolvedField || sameType(actual, expected)) return true;
  if (isNullableType(actual) && isNullableType(expected)) return matchesKnownFields(actual.inner, expected.inner);
  if (!sameFixedLayout(actual, expected)) return false;
  const other = storedFields(expected);
  return storedFields(actual).every(([, field], index) => matchesKnownFields(field, other[index][1]));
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
  if (!sameFixedLayout(left, right)) return undefined;

  const fields = [];
  const other = storedFields(right);
  for (const [index, [key, type]] of storedFields(left).entries()) {
    const [, otherType] = other[index];
    const merged = mergeKnownFields(type, otherType);
    if (merged === undefined) return undefined;
    fields.push([key, merged]);
  }
  if (!left.privateFields) return { ...left, fields };
  return { ...left, fields: fields.slice(0, left.fields.length), privateFields: fields.slice(left.fields.length) };
}

export function inferAggregateShape(node, infer, partial) {
  const read = partial ? (child) => infer(child) ?? unresolvedField : infer;
  if (node.kind === "spreadArray") return spreadLiteralLayout(node, read)?.type;
  if (node.kind === "recordConstruction") return recordConstructionLayout(node, read)?.type;
  if (node.kind === "array") {
    const types = node.elements.map(read);
    return types.includes(undefined) ? undefined : arrayType(types);
  }
  const readFields = (slots) => slots.map(({ key, value }) => [key.name, read(value)]);
  const fields = readFields(node.fields);
  const privateFields = readFields(node.privateFields ?? []);
  if ([...fields, ...privateFields].some(([, type]) => type === undefined)) return undefined;
  return recordType(fields, false, node.classIdentity, privateFields.length ? privateFields : undefined);
}
