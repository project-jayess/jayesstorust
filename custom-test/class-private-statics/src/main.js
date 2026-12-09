import { Counter } from "./counter.js";
import { print } from "jayess:console";
import { completion, next } from "jayess:iterator";

function main() {
  const first = new Counter();
  const second = new Counter();
  const cursor = Counter.advance();
  const points = next(cursor);
  if (points.value !== "points" || Counter.initial !== 19 || first.read() !== 19) { return 1; }

  const extra = next(cursor);
  if (extra.value !== "extra" || second.read() !== 39) { return 2; }
  next(cursor);
  const result = completion(cursor, 0);
  if (!result.done || result.value !== 42 || first.read() !== 42 || second.read() !== 42) { return 3; }
  print(first.read());
  return first.read();
}
