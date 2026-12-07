import { label_paths, reverse_paths, unique_paths } from "rust:native-paths";
import { print } from "jayess:console";

function main() {
  var count = 0;
  for (const entry of reverse_paths(["é", null, "./終"])) {
    if (entry !== (count === 0 ? "./終" : count === 1 ? null : "é")) { return 1; }
    count++;
  }
  if (count !== 3) { return 2; }
  for (const entry of reverse_paths(null)) { return 3; }

  count = 0;
  for (const row of unique_paths([["é", "é"], ["終"]])) {
    for (const entry of row) {
      if (entry !== (count === 0 ? "é" : "終")) { return 4; }
      count++;
    }
  }
  if (count !== 2) { return 5; }

  count = 0;
  for (const label of label_paths()) {
    if (label !== (count === 0 ? "é" : "終")) { return 6; }
    count++;
  }
  if (count !== 2) { return 7; }
  print(42);
  return 42;
}
