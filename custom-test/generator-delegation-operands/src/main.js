import { next, completion } from "jayess:iterator";
import { print } from "jayess:console";

function save(state) {
  state.reads = state.reads + 1;
  return state.value;
}

function select(saved, first, second, source) {
  if (saved !== 19 || first !== null || second !== null) { throw "unexpected operands"; }
  return source;
}

function* child(result) {
  yield 23;
  return result;
}

function* parent(state, source) {
  try {
    return (yield* select(save(state), (yield state.value), state.more ? (yield state.value) : null, source));
    yield "unreachable";
  } finally {
    yield state.value + 1;
  }
}

function main() {
  const state = { value: 19, reads: 0, more: true };
  const result = { score: 42 };
  const source = child(result);
  const iterator = parent(state, source);
  if (state.reads !== 0) { return 1; }
  const first = next(iterator);
  if (first.value !== 19 || state.reads !== 1) { return 2; }
  state.value = 21;
  const second = next(iterator);
  if (second.value !== 21) { return 3; }
  const delegated = next(iterator);
  if (delegated.value !== 23 || state.reads !== 1) { return 4; }
  const cleanup = next(iterator);
  const pending = completion(iterator, result);
  if (cleanup.value !== 22 || pending.done) { return 5; }
  const end = next(iterator);
  const returned = completion(iterator, result);
  const childResult = completion(source, result);
  if (!end.done || returned.value !== result || childResult.value !== result) { return 6; }

  state.value = 19;
  state.more = false;
  const skipped = parent(state, child(result));
  const before = next(skipped);
  const after = next(skipped);
  if (before.value !== 19 || after.value !== 23 || state.reads !== 2) { return 7; }
  print(result.score);
  return result.score;
}
