import { apply } from "./apply.js";
import { Score } from "./score.js";
import { print } from "jayess:console";
import { completion, next } from "jayess:iterator";

function* update(original, replacement) {
  var receiver = original;
  const change = () => {
    receiver = replacement;
    return 23;
  };
  return receiver.add((yield "argument") ?? change());
}

function main() {
  const original = new Score();
  const other = new Score(10);
  const alias = original;
  const read = original.reader();
  if (alias !== original || other === original || original.number !== 1 || other.number !== 2) { return 1; }
  if (read() !== 19 || apply(other, [10, 22]) !== 42 || other.total !== 42) { return 2; }

  const cursor = update(alias, other);
  const step = next(cursor);
  if (step.value !== "argument" || read() !== 19) { return 3; }
  next(cursor);
  const result = completion(cursor, 0);
  const score = result.value ?? 0;
  if (!result.done || score !== 42 || read() !== 42 || other.total !== 42) { return 4; }
  print(score);
  return score;
}
