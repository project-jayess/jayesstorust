import { entries, keys, mutable, remove, set, values } from "jayess:object";
import { print } from "jayess:console";

function sparse(select, shared) {
  return { z: shared, [select ? "b" : "c"]: null, a: 19 };
}

function joinKeys(items) {
  var result = "";
  for (const key of items) { result = `${result}${key}`; }
  return result;
}

function main() {
  const shared = { score: 42 };
  const fixed = sparse(true, shared);
  if (joinKeys(keys(fixed)) !== "abz") { return 1; }

  var index = 0;
  for (const value of values(fixed)) {
    if (index === 0 && value !== 19) { return 2; }
    if (index === 1 && value !== null) { return 3; }
    if (index === 2 && value !== shared) { return 4; }
    index++;
  }
  if (index !== 3) { return 5; }

  const dynamic = mutable({ z: null, a: shared });
  const saved = entries(dynamic);
  set(dynamic, "a", { score: 0 });
  remove(dynamic, "z");
  var found = "";
  for (const pair of saved) {
    const [key, value] = pair;
    if (key === "a" && value === shared) { found = `${found}a`; }
    if (key === "z" && value === null) { found = `${found}z`; }
  }
  if (found !== "az" || joinKeys(keys(dynamic)) !== "a") { return 6; }
  const mixed = found === "az" ? fixed : dynamic;
  if (joinKeys(keys(mixed)) !== "abz" || joinKeys(keys({})) !== "") { return 7; }

  const unicode = { "😀": null, "\ufffd": null };
  if (joinKeys(keys(unicode)) !== "\ufffd😀" || joinKeys(keys(mutable(unicode))) !== "\ufffd😀") { return 8; }
  print(42);
  return 42;
}
