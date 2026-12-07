import { assign, entries, fromEntries, get, has } from "jayess:object";
import { mutable, snapshot } from "jayess:array";
import { print } from "jayess:console";

function mutableUpdates(shared) {
  const key = shared.score === 42 ? "total" : "other";
  const original = fromEntries([[key, 19], ["owner", shared], [key, 23], ["empty", null]]);
  if (get(original, "total") !== 23 || get(original, "owner") !== shared || !has(original, "empty")) {
    return false;
  }
  const copy = fromEntries(entries(original));
  if (copy === original || get(copy, "owner") !== shared || get(copy, "total") !== 23) { return false; }
  if (assign(copy, copy) !== copy || assign(copy, { total: 42 }) !== copy) { return false; }
  if (assign(original, copy) !== original || get(original, "total") !== 42) { return false; }
  const empty = fromEntries([]);
  return !empty && !has(empty, "total");
}

function sparseTarget(left) {
  return { score: 19, [left ? "left" : "right"]: 0 };
}

function collectionUpdates(usePairs) {
  const pairs = mutable([["score", 42]]);
  const input = usePairs ? pairs : [];
  const first = fromEntries(input);
  const second = fromEntries(snapshot(pairs));
  return get(first, "score") === (usePairs ? 42 : null) && get(second, "score") === 42;
}

function fixedUpdates(shared) {
  const dense = { score: 0, owner: shared };
  if (assign(dense, { score: 42 }) !== dense || assign(dense, dense) !== dense) { return false; }
  if (dense.score !== 42 || dense.owner !== shared) { return false; }

  const sparse = sparseTarget(true);
  try { assign(sparse, { score: 0, right: 42 }); return false; } catch (reason) {
    if (reason !== "object.assign requires a present target field 'right'") { return false; }
  }
  if (sparse.score !== 19 || sparse.left !== 0) { return false; }
  const left = sparse.left === 0;
  assign(sparse, { [left ? "left" : "right"]: 42 });
  return sparse.left === 42 && sparse.right === null;
}

function main() {
  const shared = { score: 42 };
  if (!mutableUpdates(shared) || !fixedUpdates(shared)) { return 1; }
  if (!collectionUpdates(true) || !collectionUpdates(false)) { return 1; }
  print(42);
  return 42;
}
