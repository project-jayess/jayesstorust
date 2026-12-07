import * as array from "jayess:array";
import * as object from "jayess:object";
import { completion, next } from "jayess:iterator";
import { print } from "jayess:console";

function* finish(value) {
  try {
    return value;
  } finally {
    yield 42;
  }
}

function main() {
  const values = array.mutable([19]);
  const handle = finish(values);
  next(handle);
  array.push(values, 23);
  next(handle);
  const state = completion(handle, array.mutable([0]));
  const returned = state.value;
  if (!state.done || returned === null || returned !== values || array.get(returned, 1) !== 23) { return 1; }

  const record = object.mutable({ values: values });
  const nested = finish(record);
  next(nested);
  object.set(record, "extra", values);
  next(nested);
  const result = completion(nested, object.mutable({ values: array.mutable([0]) }));
  const dictionary = result.value;
  if (!result.done || dictionary === null || dictionary !== record || object.get(dictionary, "extra") !== values) { return 2; }

  const view = array.snapshot(values);
  const sequence = finish(view);
  next(sequence);
  next(sequence);
  const snapshot = completion(sequence, array.snapshot(array.mutable([0])));
  if (!snapshot.done || snapshot.value !== view) { return 3; }
  print(42);
  return 42;
}
