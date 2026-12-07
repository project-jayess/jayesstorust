import { next, completion } from "jayess:iterator";
import { print } from "jayess:console";

function* child(result) {
  yield 19;
  return result;
}

function choose(useChild, source) {
  if (useChild) { return source; }
  return [19];
}

function* parent(source) {
  try {
    return (yield* source);
    yield "unreachable";
  } finally {
    yield 23;
  }
}

function* emptyTail() {
  yield 42;
  return yield* [];
}

function main() {
  const result = { code: 42 };
  const source = child(result);
  const forwarded = parent(choose(true, source));
  const first = next(forwarded);
  const pendingChild = completion(source, result);
  if (first.value !== 19 || pendingChild.done) { return 1; }
  const cleanup = next(forwarded);
  const pendingParent = completion(forwarded, result);
  if (cleanup.value !== 23 || pendingParent.done) { return 2; }
  const end = next(forwarded);
  const completed = completion(forwarded, result);
  const childResult = completion(source, result);
  if (!end.done || completed.value !== result || childResult.value !== result) { return 3; }

  const plain = parent(choose(false, source));
  const item = next(plain);
  const cleanupPlain = next(plain);
  const endPlain = next(plain);
  const plainResult = completion(plain);
  if (item.value !== 19 || cleanupPlain.value !== 23 || !endPlain.done || plainResult.value !== null) { return 4; }
  const empty = emptyTail();
  const answer = next(empty);
  const endEmpty = next(empty);
  const emptyResult = completion(empty);
  if (!endEmpty.done || emptyResult.value !== null) { return 5; }
  const score = answer.value ?? 0;
  print(score);
  return score;
}
