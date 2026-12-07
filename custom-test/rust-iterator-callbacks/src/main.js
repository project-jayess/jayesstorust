import { mapped_rows, nullable_scores, rows } from "rust:iterator-callbacks";
import { print } from "jayess:console";
import { next } from "jayess:iterator";

function main() {
  const cursor = rows();
  const alias = cursor;
  if (mapped_rows() !== 0) { return 1; }
  const first = next(cursor);
  const pair = first.value;
  if (first.done || pair === null || pair[0] !== "19" || pair[1] !== 19 || mapped_rows() !== 1) { return 2; }
  var total = pair[1];
  for (const [text, score] of alias) {
    if (text !== "23" || score !== 23) { return 3; }
    total = total + score;
  }
  if (mapped_rows() !== 2 || total !== 42) { return 4; }

  const optional = nullable_scores();
  const present = next(optional);
  const missing = next(optional);
  const last = next(optional);
  const end = next(optional);
  if (present.done || present.value !== 19 || missing.done || missing.value !== null) { return 5; }
  if (last.done || last.value !== 23 || !end.done) { return 6; }
  print(total);
  return total;
}
