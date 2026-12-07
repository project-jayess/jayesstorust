import { print } from "jayess:console";
import { next } from "jayess:iterator";

function* items() {
  if (true) yield;
  yield 42;
  return;
}

function main() {
  const handle = items();
  const empty = next(handle);
  const value = next(handle);
  const exhausted = next(handle);
  if (empty.done || empty.value !== null) { return 1; }
  if (value.done || value.value !== 42) { return 2; }
  if (!exhausted.done || exhausted.value !== null) { return 3; }
  print(value.value);
  return 42;
}
