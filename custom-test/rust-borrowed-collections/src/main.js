import { unique, copy_deque, labels } from "rust:borrowed-collections";
import { print } from "jayess:console";

function main() {
  const values = unique(["é", "a", "é"]);
  var count = 0;
  for (const value of values) {
    if (value !== (count === 0 ? "a" : "é")) { return 1; }
    count++;
  }
  if (count !== 2) { return 1; }

  count = 0;
  for (const item of copy_deque([null, "終", null])) {
    if ((item ?? "-") !== (count === 1 ? "終" : "-")) { return 2; }
    count++;
  }
  if (count !== 3) { return 2; }
  for (const item of copy_deque(null)) { return 3; }

  count = 0;
  for (const label of labels()) {
    if (label !== (count === 0 ? "z" : "a")) { return 4; }
    count++;
  }
  if (count !== 2) { return 4; }
  print(42);
  return 42;
}
