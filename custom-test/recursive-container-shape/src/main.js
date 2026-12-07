import * as array from "jayess:array";
import * as bytes from "jayess:bytes";
import { print } from "jayess:console";

function collect(depth) {
  if (depth > 0) {
    const values = collect(depth - 1);
    array.push(values, depth);
    return values;
  }
  return array.mutable([39]);
}

function restore(depth) {
  if (depth > 0) {
    const prior = restore(depth - 1);
    var total = 0;
    for (const value of prior.values) { total = total + value; }
    return { values: array.snapshot(array.mutable([total + 1])), data: prior.data };
  }
  return { values: array.snapshot(array.mutable([40])), data: bytes.fromArray([42]) };
}

function main() {
  var total = 0;
  for (const value of collect(2)) { total = total + value; }
  const result = restore(2);
  var restored = 0;
  for (const value of result.values) { restored = restored + value; }
  if (total !== 42 || restored !== 42 || bytes.get(result.data, 0) !== 42) { return 1; }
  print(total);
  return 42;
}
