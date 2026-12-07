import { boxed_labels, cow_labels, shared_rows } from "rust:fixed-probe";
import { print } from "jayess:console";

function main() {
  const [left, right] = boxed_labels(["é", "終"]);
  if (left !== "終" || right !== "é") { return 1; }
  const [borrowed, owned] = cow_labels(["é", "unused"]);
  if (borrowed !== "終" || owned !== "é") { return 2; }

  var count = 0;
  for (const [first, second] of shared_rows([["é", "終"], ["終", "é"]])) {
    if (first !== (count === 0 ? "終" : "é") || second !== (count === 0 ? "é" : "終")) { return 3; }
    count++;
  }
  if (count !== 2) { return 4; }
  print(42);
  return 42;
}
