import * as map from "jayess:collections/map";
import * as set from "jayess:collections/set";
import * as kv from "jayess:kv";
import { waitSync } from "jayess:async";
import { stringify } from "jayess:json";
import { print } from "jayess:console";

function main() {
  const store = kv.open("store");
  const reopened = kv.open("store");
  const registry = map.fromEntries([[store, "opened"], ["store", store]]);
  const saved = map.get(registry, "store");
  if (!kv.isStore(saved) || saved !== store || map.has(registry, reopened)) { return 1; }
  if (map.get(registry, saved) !== "opened") { return 2; }

  const members = set.fromValues([store, saved, reopened]);
  if (set.size(members) !== 2 || !set.deleteValue(members, saved) || !set.has(members, reopened)) { return 3; }
  waitSync(kv.set(saved, "score", 42));
  const stored = kv.getSync(store, "score");
  if (stored === null || stringify(stored) !== "42" || !kv.hasSync(reopened, "score")) { return 4; }
  print(42);
  return 42;
}
