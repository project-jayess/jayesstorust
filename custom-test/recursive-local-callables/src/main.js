import { print } from "jayess:console";

function read(record) {
  return record?.score ?? 39;
}

function localRecord(depth, increment) {
  const wrap = (value = 0) => ({ score: value + increment, label: "ready" });
  const make = wrap;
  const previous = depth === 0 ? 38 : read(localRecord(depth - 1, increment));
  return make(previous);
}

function first(row) {
  return row?.[0] ?? 39;
}

function optionalRow(depth) {
  const wrap = function (value = 0) { return [value + 1, "row"]; };
  const make = depth > 0 ? wrap : null;
  return make?.(first(optionalRow(depth - 1)));
}

function addRow(input = { row: [0, 0], label: "" }) {
  const { row: [value, extra] } = input;
  return value + extra;
}

function partialInput(depth) {
  const step = depth > 0 ? addRow : null;
  return { score: step?.({ row: [read(partialInput(depth - 1)), 1], label: "ready" }) };
}

function main() {
  const made = localRecord(3, 1);
  const row = optionalRow(3);
  const partial = partialInput(3);
  if (made.score !== 42 || made.label !== "ready") { return 1; }
  if (row?.[0] !== 42 || row?.[1] !== "row" || optionalRow(0) !== null) { return 2; }
  if (partial.score !== 42) { return 3; }
  print(42);
  return 42;
}
