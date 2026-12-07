import { completion, next } from "jayess:iterator";
import { print } from "jayess:console";

function mark(state, digit, value) {
  state.trace = state.trace * 10 + digit;
  return value;
}

function* values(state) {
  const score = mark(state, 1, 19) + (mark(state, 2, state.left)
    ? ((yield mark(state, 3, "left")) ?? 23)
    : ((yield mark(state, 4, false)) ?? 23));
  const extra = state.left ? (false && ((yield "skipped") ?? true)) : (true && ((yield "nested") ?? true));
  if (extra === state.left) { throw "wrong branch value"; }
  return score;
}

function check(left, item, trace) {
  const state = { left, trace: 0 };
  const iterator = values(state);
  const first = next(iterator);
  if (first.done || first.value !== item || state.trace !== trace) { return false; }
  state.left = !state.left;
  if (left) {
    const nested = next(iterator);
    if (nested.done || nested.value !== "nested") { return false; }
  }
  const end = next(iterator);
  const result = completion(iterator, 0);
  return end.done && result.value === 42 && state.trace === trace;
}

function main() {
  if (!check(true, "left", 123) || !check(false, false, 124)) { return 1; }
  print(42);
  return 42;
}
