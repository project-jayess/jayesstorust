import { c_label, caption, optional_text, path_pair, rows, static_label, sum, swap, two_views } from "rust:pin-probe";
import { fromArray, get, set } from "jayess:bytes";
import { print } from "jayess:console";

function checkBorrowed() {
  const label = ["é", 19];
  const text = caption(label);
  label[0] = "replacement";
  if (text !== "é" || static_label() !== "固定" || sum([19, 23]) !== 42) { return false; }
  try { c_label("a\u0000b"); return false; } catch (message) {
    if (message !== "Rust C string input contains a NUL byte") { return false; }
  }
  return c_label("hé") === "hé";
}

function checkBytes() {
  const original = fromArray([19, 23]);
  try { two_views(original, original); return false; } catch (message) {
    if (message !== "Conflicting Rust byte buffer borrows") { return false; }
  }
  try { swap(fromArray([1])); return false; } catch (message) {
    if (message !== "Rust fixed byte array requires exactly 2 bytes") { return false; }
  }
  const copied = swap(original);
  if (get(original, 0) !== 23 || get(original, 1) !== 19) { return false; }
  two_views(original, fromArray([0, 42]));
  set(original, 0, 1);
  return get(copied, 0) === 23 && get(copied, 1) === 19
    && get(original, 0) === 1 && get(original, 1) === 42;
}

function checkOwned() {
  const [first, second] = path_pair(["é/one", "終/two"]);
  if (first !== "é/one" || second !== "終/two") { return false; }
  if (optional_text(null) !== null || optional_text("hé") !== "hé") { return false; }
  var total = 0;
  for (const row of rows([[19], [23, 0]])) {
    for (const item of row) { total = total + item; }
  }
  return total === 42;
}

function main() {
  if (!checkBorrowed()) { return 1; }
  if (!checkBytes()) { return 2; }
  if (!checkOwned()) { return 3; }
  print(42);
  return 42;
}
