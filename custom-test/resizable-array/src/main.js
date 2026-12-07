import * as array from "jayess:array";
import { print } from "jayess:console";

function main() {
  const values = array.mutable([null, "ready", 42]);
  const alias = values;
  if (array.pop(alias) !== 42 || array.length(values) !== 2) { return 1; }
  if (array.push(values, 42) !== 3 || array.get(alias, 2) !== 42) { return 2; }
  array.resize(alias, 5, null);
  if (array.length(values) !== 5 || array.get(values, 4) !== null) { return 3; }
  var seen = 0;
  for (const value of alias) {
    if (value === 42) { seen++; }
    array.pop(values);
  }
  if (seen !== 1 || !!values || array.get(values, -1) !== null) { return 4; }
  print(42);
  return 42;
}
