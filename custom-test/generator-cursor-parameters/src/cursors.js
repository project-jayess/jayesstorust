import { isInteger } from "jayess:number";

export function* make(value) {
  yield 19;
  return value;
}

function identity(source) {
  return source;
}

export function* read(source) {
  var local = identity(source);
  const result = yield* local;
  yield result?.total ?? 0;
}

export function* replace(source, replacement) {
  source = replacement;
  const result = yield* source;
  if (isInteger(result)) { yield result; }
}

function select(first, second, swap) {
  if (swap) { return select(second, first, false); }
  return first;
}

export function* recurse(first, second) {
  const result = yield* select(first, second, true);
  if (isInteger(result)) { yield result; }
}
