import * as array from "jayess:array";
import * as bytes from "jayess:bytes";
import * as map from "jayess:collections/map";
import * as set from "jayess:collections/set";
import { print } from "jayess:console";

function main() {
  const payload = bytes.fromUtf8("ok");
  const source = array.mutable([payload, null]);
  const snapshot = array.snapshot(source);
  const separate = array.snapshot(source);
  const required = array.snapshot(array.mutable([payload]));
  const registry = map.fromEntries([[snapshot, snapshot], [required, required]]);
  const stored = map.get(registry, snapshot);
  if (map.has(registry, separate) || !array.isSequence(stored, snapshot)) { return 1; }
  if (stored !== snapshot || array.isSequence(stored, required)) { return 2; }
  const members = set.fromValues([stored, snapshot, separate, required]);
  if (set.size(members) !== 3 || !set.has(members, required)) { return 3; }
  var score = 0;
  for (const item of stored) {
    if (item === null) { score = score + 40; }
    else { score = score + bytes.length(item); }
  }
  print(score);
  return score;
}
