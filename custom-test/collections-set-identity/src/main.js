import * as set from "jayess:collections/set";
import { fromUtf8, isBytes, set as writeByte, toUtf8 } from "jayess:bytes";
import { print } from "jayess:console";

function main() {
  const original = fromUtf8("a");
  const duplicate = fromUtf8("a");
  const left = set.fromValues([original, original, "plain"]);
  const right = set.fromValues([duplicate]);
  if (set.size(left) !== 2 || !set.has(left, original) || set.has(left, duplicate)) { return 1; }
  if (set.size(set.union(left, right)) !== 3 || set.size(set.intersection(left, right)) !== 0 ||
      set.size(set.difference(left, right)) !== 2) { return 2; }
  const snapshot = set.values(left);
  writeByte(original, 0, 98);
  var count = 0;
  for (const value of snapshot) {
    if (isBytes(value)) {
      if (toUtf8(value) !== "b") { return 3; }
      count = count + 1;
    }
  }
  if (count !== 1 || set.deleteValue(left, duplicate) || !set.deleteValue(left, original)) { return 4; }
  print(42);
  return 42;
}
