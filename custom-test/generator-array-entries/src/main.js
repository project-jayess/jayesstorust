import { completion, next } from "jayess:iterator";
import { print } from "jayess:console";

function mark(state, digit, value) {
  state.trace = state.trace * 10 + digit;
  return value;
}

function* values(base, state) {
  const [first, shared, saved, last] = [mark(state, 1, 19), ...mark(state, 2, base), (yield mark(state, 3, "pause")) ?? 23];
  if (shared.score !== 42 || saved !== 7) { throw "spread slots changed"; }
  return [first, ...((yield mark(state, 4, "tail")) ?? [last])];
}

function main() {
  const shared = { score: 0 };
  const base = [shared, 7];
  const state = { trace: 0 };
  const iterator = values(base, state);
  const first = next(iterator);
  if (first.value !== "pause" || state.trace !== 123) { return 1; }
  base[0] = { score: 0 };
  base[1] = 99;
  shared.score = 42;
  const last = next(iterator);
  if (last.value !== "tail" || state.trace !== 1234) { return 2; }
  const end = next(iterator);
  const result = completion(iterator, [0, 0]);
  const pair = result.value;
  if (!end.done || pair === null || pair[0] + pair[1] !== 42) { return 3; }
  print(42);
  return 42;
}
