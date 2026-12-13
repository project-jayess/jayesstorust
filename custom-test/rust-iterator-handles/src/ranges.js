import { bounded, characters, exclusive, wide } from "rust:iterator-probe";
import { next } from "jayess:iterator";
import { print } from "jayess:console";

function* remaining(source) { yield* source; }

function main() {
  const items = exclusive(19, 21);
  const first = next(items);
  const alias = items;
  var sum = first.value ?? 0;
  for (const item of remaining(alias)) { sum = sum + item; }
  if (sum !== 39) { return 1; }
  const end = next(items);
  if (!end.done) { return 2; }

  var labels = 0;
  for (const label of characters("é", "ë")) {
    if (label !== (labels === 0 ? "é" : labels === 1 ? "ê" : "ë")) { return 3; }
    labels++;
  }
  for (const item of bounded(1)) { sum = sum + item; }
  if (labels !== 3 || sum !== 42) { return 4; }

  const large = wide();
  const safe = next(large);
  if (safe.done || safe.value !== 9007199254740991) { return 5; }
  try {
    next(large);
    return 6;
  } catch (message) {
    if (message === "") { return 7; }
  }
  print(sum);
  return sum;
}
