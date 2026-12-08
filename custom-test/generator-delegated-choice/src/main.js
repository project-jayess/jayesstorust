import { completion, next } from "jayess:iterator";
import { print } from "jayess:console";

function* child(result) {
  yield 19;
  return result;
}

function select(state, source) {
  state.calls = state.calls + 1;
  return source;
}

function* parent(state, source) {
  try {
    return ((yield 1) ?? state.useChild)
      ? yield* select(state, source)
      : state.useArray ? yield* [20] : ((yield 21) ?? 42);
    yield "unreachable";
  } finally {
    yield 23;
  }
}

function pull(iterator) {
  const { value } = next(iterator);
  return value;
}

function main() {
  const state = { useChild: false, useArray: false, calls: 0 };
  const result = { score: 42 };
  const source = child(result);
  const forwarded = parent(state, source);
  if (pull(forwarded) !== 1 || state.calls !== 0) { return 1; }
  state.useChild = true;
  if (pull(forwarded) !== 19 || state.calls !== 1) { return 2; }
  const cleanup = pull(forwarded);
  const pending = completion(forwarded, result);
  if (cleanup !== 23 || pending.done) { return 3; }
  const end = next(forwarded);
  const complete = completion(forwarded, result);
  const original = completion(source, result);
  if (!end.done || complete.value !== result || original.value !== result) { return 4; }

  state.useChild = false;
  state.useArray = true;
  const array = parent(state, child(result));
  if (pull(array) !== 1 || pull(array) !== 20 || pull(array) !== 23) { return 5; }
  const arrayEnd = next(array);
  const arrayReturn = completion(array);
  if (!arrayEnd.done || arrayReturn.value !== null || state.calls !== 1) { return 6; }

  state.useArray = false;
  const scalar = parent(state, child(result));
  if (pull(scalar) !== 1 || pull(scalar) !== 21 || pull(scalar) !== 23) { return 7; }
  const scalarEnd = next(scalar);
  const scalarReturn = completion(scalar, 0);
  if (!scalarEnd.done || scalarReturn.value !== 42 || state.calls !== 1) { return 8; }
  print(result.score);
  return result.score;
}
