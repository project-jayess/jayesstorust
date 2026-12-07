import * as kv from "jayess:kv";
import * as json from "jayess:json";
import { waitSync } from "jayess:async";
import { print } from "jayess:console";
import { existsSync, removeRecursiveSync } from "jayess:fs";

function exercise() {
  const store = kv.open("kv-probe", {});
  kv.setSync(store, "A", { count: 1 });
  waitSync(kv.set(store, "A", { count: 42 }));
  kv.setSync(store, "a", null);
  kv.setSync(store, "é", true);
  const reopened = kv.open("kv-probe");
  const item = waitSync(kv.get(reopened, "A"));
  if (item === null || json.stringify(item) !== "{\"count\":42}") { return 2; }
  const storedNull = kv.getSync(reopened, "a");
  if (storedNull === null || json.kind(storedNull) !== "null" || kv.getSync(reopened, "missing") !== null) { return 3; }
  var index = 0;
  for (const key of waitSync(kv.keys(reopened))) {
    if (index === 0 && key !== "A" || index === 1 && key !== "a" || index === 2 && key !== "é") { return 4; }
    index = index + 1;
  }
  if (index !== 3 || !waitSync(kv.has(reopened, "é"))) { return 5; }
  if (!waitSync(kv.deleteKey(reopened, "é")) || kv.deleteKeySync(reopened, "é")) { return 6; }
  try { kv.getSync(reopened, "../escape"); return 7; } catch (message) {}
  return 0;
}

function main() {
  if (existsSync("kv-probe")) { return 1; }
  const result = exercise();
  removeRecursiveSync("kv-probe");
  if (result !== 0) { return result; }
  print(42);
  return 42;
}
