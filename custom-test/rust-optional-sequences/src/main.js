import { borrowed_labels, flags, labels, numbers, optional_flags, static_numbers } from "rust:optional-probe";
import * as array from "jayess:array";
import { print } from "jayess:console";

function checkLabels() {
  const returned = borrowed_labels(labels(["é", null, "終"]));
  var count = 0;
  for (const label of returned) {
    if (label !== (count === 0 ? "é" : count === 1 ? null : "終")) { return false; }
    count = count + 1;
  }
  return count === 3;
}

function main() {
  const copied = numbers([19, null, 23]);
  var result = 0;
  var missing = 0;
  for (const value of copied) {
    if (value === null) { missing = missing + 1; }
    else { result = result + value; }
  }
  if (result !== 42 || missing !== 1) { return 1; }
  const source = array.mutable([21, 21]);
  const snapshot = numbers(source);
  array.push(source, 4);
  var sum = 0;
  for (const value of snapshot) { sum = sum + (value ?? 0); }
  if (sum !== 42) { return 2; }
  const promoted = optional_flags(flags());
  if (promoted === null || optional_flags(null) !== null) { return 3; }
  var count = 0;
  for (const flag of promoted) { if (flag === true) { count = count + 1; } }
  if (count !== 1) { return 4; }
  var stable = 0;
  for (const value of static_numbers()) { stable = stable + (value ?? 0); }
  if (stable !== result || !checkLabels()) { return 5; }
  print(result);
  return result;
}
