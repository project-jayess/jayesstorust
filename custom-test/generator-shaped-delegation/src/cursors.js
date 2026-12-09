import { isInteger } from "jayess:number";

function* child(score) {
  const separate = function* () { return "independent completion"; };
  separate();
  try {
    yield 19;
    return score;
  } finally {
    score.total = score.total + 23;
    yield 23;
  }
}

function* forward(score) {
  return yield* child(score);
}

function select(score, delegate) {
  return delegate ? forward(score) : [42];
}

export function* readScore(score, delegate) {
  const selected = select(score, delegate);
  const alias = selected;
  const result = (yield* alias) ?? score;
  yield result.total;
  return result;
}

export function* readAnonymous() {
  const make = function* (input) { return { total: input + 1 }; };
  const result = yield* make((yield 8) ?? 41);
  yield result?.total ?? 0;
}

function* numberCursor() {
  yield 19;
  return 23;
}

export function* readReassigned(score) {
  var source = child(score);
  source = numberCursor();
  const result = yield* source;
  if (isInteger(result)) { yield result; }
}
