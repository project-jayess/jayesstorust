import { completion, next } from "jayess:iterator";

function mark(state, digit, value) {
  state.trace = state.trace * 10 + digit;
  return value;
}

function add(first, second, third) {
  return first + second + third;
}

function* stagedCall(state) {
  var base = mark(state, 1, state.score);
  const suspend = () => { base = 100; return mark(state, 2, "first"); };
  return add(
    base,
    (yield suspend()) ?? mark(state, 3, 18),
    (yield ((yield mark(state, 4, "inner")) ?? mark(state, 5, "outer"))) ?? mark(state, 6, 19)
  );
}

export function checkEager() {
  const state = { trace: 0, score: 5 };
  const iterator = stagedCall(state);
  if (state.trace !== 0) { return false; }
  const first = next(iterator);
  if (first.done || first.value !== "first" || state.trace !== 12) { return false; }
  state.score = 50;
  const second = next(iterator);
  if (second.done || second.value !== "inner" || state.trace !== 1234) { return false; }
  const third = next(iterator);
  if (third.done || third.value !== "outer" || state.trace !== 12345) { return false; }
  const end = next(iterator);
  const result = completion(iterator, 0);
  return end.done && result.value === 42 && state.trace === 123456;
}
