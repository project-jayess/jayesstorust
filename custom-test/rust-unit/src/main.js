import { distinct, fixed, round_trip } from "rust:unit-probe";
import { print } from "jayess:console";

function count(values) {
  var length = 0;
  for (const value of values) {
    if (value !== null) { throw "unit item must be null"; }
    length++;
  }
  return length;
}

function main() {
  const pair = fixed([null, null]);
  if (pair[0] !== null || pair[1] !== null) { return 1; }
  if (count(round_trip([])) !== 0 || count(round_trip([null, null, null])) !== 3) { return 2; }
  if (count(distinct([null, null])) !== 1) { return 3; }
  print(42);
  return 42;
}
