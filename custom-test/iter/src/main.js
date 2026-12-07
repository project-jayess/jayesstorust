import { chain, next, range, take, toArray } from "jayess:iter";
import { print } from "jayess:console";

function* tail() { yield "end"; }

function main() {
  const values = range(10, 0, -2);
  const empty = take(values, 0);
  for (const value of empty) { return 1; }
  if (next(values) !== 10) { return 2; }
  var total = 0;
  for (const value of take(values, 2)) { total = total + value; }
  for (const value of toArray(values)) { total = total + value; }
  if (total !== 20 || next(values) !== null) { return 3; }
  const mixed = chain(range(1, 2, 1), tail());
  if (next(mixed) !== 1 || next(mixed) !== "end" || next(mixed) !== null) { return 4; }
  try { range(0, 1, 0); return 5; } catch (message) {}
  try { take(values, -1); return 6; } catch (message) {}
  print(42);
  return 42;
}
