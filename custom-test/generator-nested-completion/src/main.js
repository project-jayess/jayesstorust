import { completion, next } from "jayess:iterator";
import { print } from "jayess:console";

function* child(score) {
  return score;
}

function select(first, second, cursor) {
  return cursor;
}

function* collect(prepare, score) {
  const selection = prepare
    ? select((yield 19) ?? 0, (yield 23) ?? 0, child(score))
    : child(score);
  const result = yield* selection;
  yield result?.total ?? 0;
  return result;
}

function main() {
  const score = { total: 42 };
  const staged = collect(true, score);
  if (next(staged).value !== 19 || next(staged).value !== 23 || next(staged).value !== 42 || !next(staged).done) { return 1; }
  const direct = collect(false, score);
  if (next(direct).value !== 42 || !next(direct).done) { return 2; }
  if (completion(staged, score).value !== score || completion(direct, score).value !== score) { return 3; }
  print(42);
  return 42;
}
