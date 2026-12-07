import { completion, next } from "jayess:iterator";
import { print } from "jayess:console";

function mark(state, digit, value) {
  state.trace = state.trace * 10 + digit;
  return value;
}

function* logical(state, optional) {
  const first = mark(state, 1, false) && ((yield "skipped and") ?? true);
  const second = mark(state, 2, true) || ((yield "skipped or") ?? false);
  const base = mark(state, 3, optional) ?? ((yield "fallback") ?? 42);
  const third = mark(state, 4, true) && ((yield "and") ?? true);
  const fourth = mark(state, 5, false) || ((yield null) ?? true);
  if (first || !second || !third || !fourth) { throw "wrong logical value"; }
  return base;
}

function* tested(state) {
  var index = 0;
  while (mark(state, index + 1, index < 2) && ((yield index) ?? true)) {
    index++;
    yield index + 20;
  }
  while (index === 2 || ((yield "last test") ?? false)) {
    index++;
    yield 23;
  }
  return 42;
}

function check(iterator, expected) {
  for (const value of expected) {
    const item = next(iterator);
    if (item.done || item.value !== value) { return false; }
  }
  const done = next(iterator);
  const result = completion(iterator, 0);
  return done.done && result.value === 42;
}

function optional(present) {
  return present ? 42 : null;
}

function main() {
  const trace = { trace: 0 };
  if (!check(logical(trace, optional(true)), ["and", null]) || trace.trace !== 12345) { return 1; }
  trace.trace = 0;
  if (!check(logical(trace, optional(false)), ["fallback", "and", null]) || trace.trace !== 12345) { return 2; }
  trace.trace = 0;
  if (!check(tested(trace), [0, 21, 1, 22, 23, "last test"]) || trace.trace !== 123) { return 3; }
  print(42);
  return 42;
}
