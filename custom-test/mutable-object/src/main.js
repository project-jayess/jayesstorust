import * as object from "jayess:object";
import { print } from "jayess:console";

function main() {
  const item = object.mutable({ score: 42, label: "ready", empty: null });
  const alias = item;
  object.set(alias, "extra", 42);
  if (!object.has(item, "extra") || object.get(item, "extra") !== 42) { return 1; }
  if (!object.has(item, "empty") || object.get(item, "empty") !== null) { return 2; }
  if (!object.remove(alias, "empty") || object.remove(item, "empty")) { return 3; }
  if (object.has(item, "empty") || object.get(item, "empty") !== null) { return 4; }
  var count = 0;
  for (const key in item) {
    if (!object.remove(alias, key)) { return 5; }
    count++;
  }
  if (count !== 3 || !!item || item !== alias) { return 6; }
  print(42);
  return 42;
}
