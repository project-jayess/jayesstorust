import * as set from "jayess:collections/set";
import { print } from "jayess:console";

function main() {
  const left = set.fromValues(["first", 42, "first", null]);
  const right = set.create();
  if (!set.isSet(left) || set.isSet(null) || set.size(left) !== 3) { return 1; }
  if (set.add(right, 42) !== right || !set.has(right, 42) || set.has(right, "42")) { return 2; }
  set.add(right, true);
  const combined = set.union(left, right);
  const shared = set.intersection(left, right);
  const rest = set.difference(left, right);
  if (set.size(shared) !== 1 || !set.has(shared, 42) || set.size(rest) !== 2 || !set.has(rest, null)) { return 3; }
  var index = 0;
  for (const item of set.values(combined)) {
    if (index === 0 && item !== "first" || index === 1 && item !== 42 ||
        index === 2 && item !== null || index === 3 && item !== true) { return 4; }
    index = index + 1;
  }
  if (index !== 4 || set.size(left) !== 3 || set.size(right) !== 2) { return 5; }
  const entries = set.entries(right);
  for (const entry of entries) {
    if (entry[0] !== entry[1]) { return 6; }
  }
  if (!set.deleteValue(right, 42) || set.deleteValue(right, 42) || set.clear(right) !== right || set.size(right) !== 0) { return 7; }
  print(42);
  return 42;
}
