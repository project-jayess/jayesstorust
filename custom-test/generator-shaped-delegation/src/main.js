import { completion, next } from "jayess:iterator";
import { print } from "jayess:console";
import { readAnonymous, readReassigned, readScore } from "./cursors.js";

function main() {
  const score = { total: 19 };
  const cursor = readScore(score, true);
  if (next(cursor).value !== 19 || score.total !== 19) { return 1; }
  if (next(cursor).value !== 23 || score.total !== 42) { return 2; }
  if (next(cursor).value !== 42 || !next(cursor).done) { return 3; }
  if (completion(cursor, score).value !== score) { return 4; }

  const plain = readScore(score, false);
  if (next(plain).value !== 42 || next(plain).value !== 42 || !next(plain).done) { return 5; }
  const anonymous = readAnonymous();
  if (next(anonymous).value !== 8 || next(anonymous).value !== 42 || !next(anonymous).done) { return 6; }

  const reassigned = readReassigned(score);
  if (next(reassigned).value !== 19 || next(reassigned).value !== 23 || !next(reassigned).done) { return 7; }
  print(42);
  return 42;
}
