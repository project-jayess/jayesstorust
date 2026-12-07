import { deque_items, map_entries } from "rust:iterator-probe";
import { print } from "jayess:console";
import { next } from "jayess:iterator";

function main() {
  const entries = map_entries();
  const first = next(entries);
  const pair = first.value;
  if (first.done || pair === null || pair[0] !== "a" || pair[1] !== 19) { return 1; }
  var total = 19;
  var count = 0;
  for (const [key, value] of entries) {
    if (count === 0 && (key !== "é" || value !== null)) { return 2; }
    if (count === 1 && (key !== "終" || value !== 23)) { return 3; }
    total = total + (value ?? 0);
    count++;
  }
  if (total !== 42 || count !== 2) { return 4; }
  var dequeTotal = 0;
  for (const value of deque_items()) { dequeTotal = dequeTotal + value; }
  if (dequeTotal !== 42) { return 5; }
  print(total);
  return total;
}
