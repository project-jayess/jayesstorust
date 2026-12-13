import { mutable, push, snapshot } from "jayess:array";

export function copy_rows(rows) {
  return rows;
}

export function append(values) {
  push(values, 23);
  return values;
}

export function broken() {
  const nested = snapshot(mutable(["staged"]));
  return snapshot(mutable([[nested, 42], [nested, "wrong kind"]]));
}
