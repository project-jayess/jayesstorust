import { completion, next } from "jayess:iterator";
import { print } from "jayess:console";

function* finish(mode, object) {
  yield 1;
  return mode === 0 ? object : mode === 1 ? 42 : null;
}

function example(mode, state) {
  state.calls = state.calls + 1;
  return mode === 0 ? { score: 0 } : mode === 1 ? 0 : null;
}

function main() {
  const captured = { score: 42 };
  const state = { calls: 0 };
  const object = finish(0, captured);
  const number = finish(1, captured);
  const missing = finish(2, captured);
  const pending = completion(object, example(0, state));
  if (pending.done || pending.value !== null) { return 1; }
  for (const item of [object, number, missing]) {
    next(item);
    next(item);
  }
  const objectResult = completion(object, example(1, state));
  if (!objectResult.done || objectResult.value !== captured) { return 2; }
  const numberResult = completion(number, example(0, state));
  if (numberResult.value !== 42) { return 3; }
  const absent = completion(missing, example(2, state));
  const mismatch = completion(number, "");
  const nil = completion(number, null);
  const typed = completion(number, 0);
  const typedNumber = typed.value;
  if (!absent.done || absent.value !== null || mismatch.value !== null || nil.value !== null) { return 4; }
  if (typedNumber === null || typedNumber + 0 !== 42 || state.calls !== 4) { return 5; }
  print(typedNumber);
  return 42;
}
