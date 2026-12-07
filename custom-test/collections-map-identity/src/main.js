import * as map from "jayess:collections/map";
import { fromUtf8, isBytes, set as writeByte, toUtf8 } from "jayess:bytes";
import { print } from "jayess:console";

function main() {
  const key = fromUtf8("a");
  const other = fromUtf8("a");
  const value = fromUtf8("a");
  const entries = map.fromEntries([[key, value], [other, 42]]);
  if (map.size(entries) !== 2 || map.get(entries, key) !== value || map.get(entries, other) !== 42) { return 1; }
  const snapshots = map.values(entries);
  writeByte(key, 0, 98);
  writeByte(value, 0, 99);
  if (!map.has(entries, key) || map.has(entries, fromUtf8("b"))) { return 2; }
  var observed = 0;
  for (const member of snapshots) {
    if (isBytes(member)) {
      if (toUtf8(member) !== "c") { return 3; }
      observed = observed + 1;
    }
  }
  if (observed !== 1 || map.set(entries, key, 9) !== entries || map.size(entries) !== 2) { return 4; }
  map.setAll(entries, [[key, value]]);
  if (map.get(entries, key) !== value) { return 5; }
  if (map.deleteKey(entries, fromUtf8("a"))) { return 6; }
  map.deleteAll(entries, [other]);
  if (map.has(entries, other) || !map.deleteKey(entries, key) || map.size(entries) !== 0) { return 7; }
  print(42);
  return 42;
}
