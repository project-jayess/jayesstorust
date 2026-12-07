import { completion, next } from "jayess:iterator";
import { print } from "jayess:console";

function mark(state, digit, value) {
  state.trace = state.trace * 10 + digit;
  return value;
}

function sparse(left) {
  return { keep: null, [left ? "present" : "absent"]: 7 };
}

function* values(source, state) {
  const record = {
    keep: 1,
    ...source,
    [mark(state, 1, state.left) ? "first" : "other"]: 19,
    [mark(state, 2, state.left) ? "second" : "missing"]: (yield mark(state, 3, "value")) ?? 23,
  };
  if (record.present !== 7 || record.absent !== null || record.keep !== null) { throw "spread fields changed"; }
  if (record.other !== null || record.missing !== null) { throw "the computed key changed"; }
  const result = { leading: record.first, [(yield mark(state, 4, "key")) ?? "tail"]: record.second };
  return (result.leading ?? 0) + (result.tail ?? 0);
}

function main() {
  const source = sparse(true);
  const state = { trace: 0, left: true };
  const iterator = values(source, state);
  const first = next(iterator);
  if (first.value !== "value" || state.trace !== 123) { return 1; }
  source.present = 99;
  state.left = false;
  const last = next(iterator);
  if (last.value !== "key" || state.trace !== 1234) { return 2; }
  const end = next(iterator);
  const result = completion(iterator, 0);
  if (!end.done || result.value !== 42) { return 3; }
  print(42);
  return 42;
}
