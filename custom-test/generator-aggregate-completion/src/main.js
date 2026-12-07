import { fromUtf8, set, toUtf8 } from "jayess:bytes";
import { completion, next } from "jayess:iterator";
import { print } from "jayess:console";

function* finish(record) {
  try {
    return record;
  } finally {
    yield 42;
  }
}

function* arrayResult() {
  return ["native", 42];
}

function main() {
  const original = { code: 42, data: fromUtf8("a") };
  const handle = finish(original);
  const shape = { code: 0, data: fromUtf8("") };
  const before = completion(handle, shape);
  if (before.done || before.value !== null) { return 1; }
  const item = next(handle);
  if (item.done || item.value !== 42) { return 2; }
  const data = original.data;
  set(data, 0, 98);
  next(handle);
  const state = completion(handle, shape);
  const result = state.value;
  if (!state.done || result === null || result !== original) { return 3; }
  if (result.code !== 42 || toUtf8(result.data) !== "b") { return 4; }
  const mismatch = completion(handle, { code: 0, other: fromUtf8("") });
  if (!mismatch.done || mismatch.value !== null) { return 5; }
  const array = arrayResult();
  next(array);
  const arrayState = completion(array, ["", 0]);
  const pair = arrayState.value;
  if (!arrayState.done || pair === null || pair[0] !== "native" || pair[1] !== 42) { return 6; }
  print(42);
  return 42;
}
