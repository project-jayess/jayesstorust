import * as array from "jayess:array";
import * as object from "jayess:object";
import { print } from "jayess:console";

function first(items) {
  for (const value of array.snapshot(items)) { return value; }
  return null;
}

function lookup(record, key) {
  return object.get(record, key) ?? "missing";
}

function main() {
  const items = array.mutable(["ready", false]);
  const record = object.mutable({ ready: true });
  var status = 42;
  status = first(items);
  if (status !== "ready") { return 1; }
  status = array.get(items, 1);
  if (status !== false) { return 2; }
  status = array.get(items, 2);
  if (status !== null) { return 3; }
  status = lookup(record, "ready");
  if (status !== true) { return 4; }
  status = lookup(record, "other");
  if (status !== "missing") { return 5; }
  print(42);
  return 42;
}
