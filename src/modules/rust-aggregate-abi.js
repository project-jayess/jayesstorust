import { arrayType } from "../semantic/value-types.js";
import { rustFixedArrayLayout } from "./rust-fixed-array.js";
import { rustBorrowedTuple, rustTupleFields } from "./rust-tuple-types.js";

function tupleFields(type) {
  return rustTupleFields(rustBorrowedTuple(type) ?? type);
}

export function rustAggregateFields(type) {
  const array = rustFixedArrayLayout(type);
  return array ? Array(array.length).fill(array.element) : tupleFields(type);
}

export function rustAggregateAbiType(type, readField) {
  const array = rustFixedArrayLayout(type);
  if (array) {
    // Even an empty array must have an element type supported in this direction.
    const element = readField(array.element);
    return element && arrayType(Array(array.length).fill(element));
  }
  const fields = tupleFields(type)?.map(readField);
  return fields && !fields.includes(undefined) ? arrayType(fields) : undefined;
}
