import { isInteger } from "jayess:number";

function mark(state, digit) {
  state.trace = state.trace * 10 + digit;
  return digit;
}

function choose(state, source, token) {
  mark(state, 2);
  return source;
}

function score(first, completion, last) {
  return isInteger(completion) ? first + completion + last : 0;
}

export function* child() {
  try {
    yield 13;
    return 38;
  } finally {
    yield 21;
  }
}

export function* parent(state, source) {
  const points = score(mark(state, 1), yield* choose(state, source, yield 8), mark(state, 3));
  yield points;
  const noValue = yield* [5, 7];
  return noValue ?? points;
}

export function* selected(source, useSource) {
  return (useSource ? yield* source : 42) ?? 0;
}

export function* alternatives(useCursor) {
  const source = useCursor ? child() : [6];
  const value = yield* source;
  return value ?? 42;
}

export function* test() {
  var first = true;
  while ((yield* flag(first)) === true) {
    first = false;
    yield 42;
  }
}

function* flag(active) {
  if (active) yield 34;
  return active;
}
