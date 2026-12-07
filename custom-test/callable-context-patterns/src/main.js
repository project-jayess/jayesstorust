import * as thread from "jayess:thread";
import { print } from "jayess:console";

function score(key, { [key]: value = 40, ...rest }, adjustment = 1, ...extras) {
  var remaining = 0;
  for (const name in rest) { remaining = remaining + 1; }
  for (const extra of extras) { adjustment = adjustment + (extra ?? 0); }
  return value + adjustment + remaining;
}

function first([value = 42, ...tail] = []) {
  for (const extra of tail) { value = value + (extra ?? 0); }
  return value;
}

function main() {
  const omitted = thread.join(thread.spawn(score, ["missing", { score: 10 }]));
  const present = thread.join(thread.spawn(score, ["score", { score: 37, other: 0 }, 1, 1, 2]));
  if (omitted !== 42 || present !== 42) { return 1; }
  if (thread.join(thread.spawn(first, [])) !== 42) { return 2; }
  if (thread.join(thread.spawn(first, [[40, 2]])) !== 42) { return 3; }
  print(42);
  return 42;
}
