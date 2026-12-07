import { increment, optional, offset, labels } from "rust:borrowed-map-probe";
import * as object from "jayess:object";
import { print } from "jayess:console";

function maybe(value, present) {
  if (present) { return value; }
  return null;
}

function main() {
  const input = object.mutable({ "é": 18, "終": 22 });
  const copied = increment(input);
  object.set(input, "終", 0);
  if (object.get(copied, "終") !== 23 || optional(input) !== 0) { return 1; }
  if (optional(null) !== 0 || optional({ "終": 40 }) !== 40) { return 2; }
  if (offset([maybe(input, true), 24]) !== 42 || offset([maybe(input, false), 42]) !== 42) { return 3; }
  const initial = labels();
  object.set(initial, "終", 3);
  const fresh = labels();
  const score = (object.get(copied, "é") ?? 0) + (object.get(fresh, "終") ?? 0);
  print(score);
  return score;
}
