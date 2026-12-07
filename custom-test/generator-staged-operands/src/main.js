import { completion, next } from "jayess:iterator";
import { print } from "jayess:console";

function note(state, step, value) {
  state.trace = state.trace * 10 + step;
  return value;
}

function* values(state) {
  const total = note(state, 1, state.score) + note(state, 2, 3) * ((yield note(state, 3, 19)) ?? note(state, 4, 4));
  const text = `${note(state, 5, "score ")}${(yield note(state, 6, 23)) ?? total}${note(state, 7, ".")}`;
  if (text !== "score 22.") { throw "operand was reevaluated"; }
  return 42;
}

function* loop(state) {
  var index = 0;
  while (note(state, 1, index) < ((yield note(state, 2, index)) ?? 2)) {
    index++;
    yield index + 20;
  }
  return 42;
}

function matches(iterator, expected) {
  for (const value of expected) {
    const item = next(iterator);
    if (item.done || item.value !== value) { return false; }
  }
  const end = next(iterator);
  return end.done;
}

function main() {
  const state = { trace: 0, score: 10 };
  const iterator = values(state);
  if (state.trace !== 0) { return 1; }
  const first = next(iterator);
  if (first.value !== 19 || state.trace !== 123) { return 1; }
  state.score = 99;
  const second = next(iterator);
  if (second.value !== 23 || state.trace !== 123456) { return 2; }
  const end = next(iterator);
  const result = completion(iterator);
  if (!end.done || state.trace !== 1234567 || result.value !== 42) { return 3; }
  const trace = { trace: 0 };
  const counted = loop(trace);
  if (!matches(counted, [0, 21, 1, 22, 2]) || trace.trace !== 121212) { return 4; }
  const countedResult = completion(counted);
  if (countedResult.value !== 42) { return 4; }
  print(42);
  return 42;
}
