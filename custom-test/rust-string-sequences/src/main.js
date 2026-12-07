import { extend_text, tail_text, optional_text, borrowed_tail, matches_labels, static_labels } from "rust:text-probe";
import * as array from "jayess:array";
import { print } from "jayess:console";

function main() {
  const source = array.mutable(["first", "é"]);
  const copied = optional_text(tail_text(extend_text(source)));
  array.push(source, "later");
  if (copied === null || optional_text(null) !== null) { return 1; }
  var count = 0;
  for (const label of copied) {
    if (label !== (count === 0 ? "é" : "終")) { return 2; }
    count = count + 1;
  }
  if (count !== 2) { return 3; }
  for (const label of tail_text(["first", "ready"])) {
    if (label !== "ready") { return 4; }
  }
  if (!matches_labels(borrowed_tail(["first", "é", "終"]))) { return 5; }
  if (!matches_labels(static_labels()) || matches_labels(null)) { return 6; }
  print(42);
  return 42;
}
