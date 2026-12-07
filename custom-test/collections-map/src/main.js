import * as map from "jayess:collections/map";
import { print } from "jayess:console";

function main() {
  const items = map.fromEntries([["first", 1], [42, "number"], ["first", 2]]);
  if (!map.isMap(items) || map.isMap(null) || map.size(items) !== 2) { return 1; }
  if (map.get(items, "first") !== 2 || map.get(items, 42) !== "number" || map.get(items, "42") !== null) { return 2; }
  if (map.set(items, "42", null) !== items || !map.has(items, "42") || map.has(items, null)) { return 3; }
  map.setAll(items, [[42, "updated"], [true, 7]]);
  const snapshot = map.entries(items);
  map.deleteAll(items, [42, "42"]);
  var count = 0;
  for (const pair of snapshot) {
    if (count === 0 && (pair[0] !== "first" || pair[1] !== 2)) { return 4; }
    if (count === 1 && (pair[0] !== 42 || pair[1] !== "updated")) { return 5; }
    if (count === 2 && (pair[0] !== "42" || pair[1] !== null)) { return 6; }
    if (count === 3 && (pair[0] !== true || pair[1] !== 7)) { return 7; }
    count = count + 1;
  }
  if (count !== 4 || map.size(items) !== 2 || !map.deleteKey(items, true) || map.deleteKey(items, true)) { return 8; }
  if (map.clear(items) !== items || map.size(items) !== 0 || map.size(map.create()) !== 0) { return 9; }
  print(42);
  return 42;
}
