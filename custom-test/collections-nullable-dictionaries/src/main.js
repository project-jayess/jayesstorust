import * as bytes from "jayess:bytes";
import * as map from "jayess:collections/map";
import * as object from "jayess:object";
import * as set from "jayess:collections/set";
import { print } from "jayess:console";

function main() {
  const buffer = bytes.fromArray([42]);
  const required = object.mutable({ value: buffer });
  const optional = object.mutable({ value: buffer, pending: null });
  const distinct = object.mutable({ value: buffer, pending: null });
  const index = map.fromEntries([[optional, required], [required, optional]]);
  const value = map.get(index, required);
  if (map.has(index, distinct) || !object.isDictionary(value, optional)) { return 1; }
  if (value !== optional || object.isDictionary(value, required)) { return 2; }
  const members = set.fromValues([value, optional, required, distinct]);
  if (set.size(members) !== 3 || !set.has(members, required)) { return 3; }
  if (!object.has(value, "pending") || object.get(value, "pending") !== null) { return 4; }
  object.set(value, "pending", buffer);
  const stored = object.get(optional, "pending");
  if (stored === null || stored !== buffer) { return 5; }
  const score = bytes.get(stored, 0);
  print(score);
  return score;
}
