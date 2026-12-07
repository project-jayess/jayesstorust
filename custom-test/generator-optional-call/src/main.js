import { completion, next } from "jayess:iterator";
import { print } from "jayess:console";

function add(left, right) {
  return left + right;
}

function choose(present) {
  return present ? add : null;
}

function mark(state, digit, value) {
  state.trace = state.trace * 10 + digit;
  return value;
}

function* result(present, state) {
  const callee = choose(present);
  return callee?.(mark(state, 1, 19), (yield mark(state, 2, "argument")) ?? 23) ?? 42;
}

function main() {
  const state = { trace: 0 };
  const skipped = result(false, state);
  const missing = next(skipped);
  const fallback = completion(skipped, 0);
  if (!missing.done || state.trace !== 0 || fallback.value !== 42) { return 1; }
  const selected = result(true, state);
  const first = next(selected);
  if (first.done || first.value !== "argument" || state.trace !== 12) { return 2; }
  const end = next(selected);
  const complete = completion(selected, 0);
  if (!end.done || state.trace !== 12 || complete.value !== 42) { return 3; }
  print(42);
  return 42;
}
