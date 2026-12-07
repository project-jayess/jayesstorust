import { concat, includes, indexOf, mutable, push, reverse, slice } from "jayess:array";
import { print } from "jayess:console";

function fixedCopies(shared) {
  const fixed = [19, shared, 23];
  const reversed = reverse(slice(fixed, 1));
  const combined = concat([], concat(reversed, [null, "end"]));
  if (indexOf(combined, 23) !== 0 || indexOf(combined, shared) !== 1) { return false; }
  if (indexOf(combined, null) !== 2 || indexOf(combined, "end") !== 3) { return false; }
  fixed[1] = { score: 0 };
  return includes(combined, shared) && !includes(fixed, shared) && !slice(fixed, 2, 1);
}

function append(items, value) {
  return push(items, value);
}

function mutationOrder(items) {
  const copied = slice(items, -6, append(items, 23));
  const combined = concat(copied, slice(items, append(items, 42) - 1, 100));
  return indexOf(copied, 23) === 1 && !includes(copied, 42) && indexOf(combined, 42) === 2;
}

function choose(useItems, items) {
  return reverse(useItems ? items : []);
}

function concatAlias(items) {
  const copy = concat(items, [push(items, 42)]);
  return indexOf(copy, 42) === 1 && indexOf(copy, 2) === 2;
}

function bounds(items) {
  try { slice(items, 0.5, append(items, 7)); } catch (message) {
    return message === "array.slice: expected a finite whole number" && includes(items, 7);
  }
  return false;
}

function main() {
  const items = mutable([19]);
  if (!fixedCopies({ score: 42 }) || !mutationOrder(items) || !bounds(items)) { return 1; }
  if (indexOf(choose(true, items), 42) !== 1 || !!choose(false, items) || !!concat([], [])) { return 2; }
  if (indexOf(items, 42) !== 2 || !concatAlias(mutable([19]))) { return 3; }
  print(42);
  return 42;
}
