import { byte_rows, extend_rows, labels, nested } from "rust:cow-probe";
import { get, length } from "jayess:bytes";
import { print } from "jayess:console";

function main() {
  var index = 0;
  for (const label of labels(["é", null])) {
    if (index === 0 && label !== "é" || index === 1 && label !== null) { return 1; }
    index++;
  }
  if (index !== 2) { return 2; }

  var score = 0;
  for (const original of byte_rows()) {
    if (original !== null) {
      const changed = extend_rows([original]);
      for (const row of changed) { score = get(row, 0) + get(row, 1); }
      if (length(original) !== 1) { return 3; }
    }
  }
  for (const row of nested([["ready"]])) {
    for (const value of row) { if (value !== "ready") { return 4; } }
  }
  if (score !== 42) { return 5; }
  print(score);
  return score;
}
