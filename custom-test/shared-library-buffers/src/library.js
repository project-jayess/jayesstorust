import { length } from "jayess:bytes";
import { push } from "jayess:array";
import { set } from "jayess:object";

export function relay(text, bytes) {
  return { text: text, bytes: bytes, length: length(bytes) };
}

export function optional(value) {
  return value;
}

export function numbers(values) {
  return { values: values };
}

export function grow(values, value) {
  push(values, value);
  return values;
}

export function dictionary(values) {
  if (values !== null) { set(values, "z", null); }
  return { entries: values };
}

export function flags(values) {
  return values;
}

export function labels(values) {
  return values;
}

export function chunks(values) {
  return values;
}

export function nullableNumbers(values) {
  return values;
}

export function nullableFlags(values) {
  return values;
}

export function nullableLabels(values) {
  return values;
}

export function nullableChunks(values) {
  return values;
}

export function nestedChunks(rows) {
  return rows;
}

export function denseRows(rows) {
  return rows;
}

export function sparseRows(rows) {
  return rows;
}

export function records(rows) {
  return { rows: rows };
}
