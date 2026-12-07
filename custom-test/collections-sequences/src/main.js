import * as array from "jayess:array";
import * as map from "jayess:collections/map";
import * as set from "jayess:collections/set";
import { print } from "jayess:console";

function main() {
  const source = array.mutable([19, 23]);
  const numbers = array.snapshot(source);
  const separate = array.snapshot(source);
  const labels = array.snapshot(array.mutable(["total"]));
  const registry = map.fromEntries([[numbers, labels], [labels, numbers]]);
  const stored = map.get(registry, labels);
  if (!array.isSequence(stored, numbers) || stored !== numbers || map.has(registry, separate)) { return 1; }
  if (array.isSequence(stored, labels)) { return 2; }

  array.push(source, 99);
  const members = set.fromValues([stored, numbers, separate, labels]);
  if (set.size(members) !== 3 || !set.has(members, separate)) { return 3; }
  var total = 0;
  for (const number of stored) { total = total + number; }
  if (total !== 42) { return 4; }
  print(total);
  return total;
}
