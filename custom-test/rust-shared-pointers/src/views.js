import { pointer_labels, pointer_rows } from "rust:pointer-probe";
import { get, set } from "jayess:bytes";
import { print } from "jayess:console";

function readRows() {
  const prefix = "local";
  return pointer_rows(`${prefix} text`);
}

function main() {
  const [first, second] = pointer_labels("café");
  if (first !== "café" || second !== first) { return 1; }
  var present = 0;
  var absent = 0;
  for (const row of readRows()) {
    if (row === null) {
      absent++;
      continue;
    }
    const [label, bytes] = row;
    if (label !== "local text" || get(bytes, 0) !== 108) { return 2; }
    set(bytes, 0, 0);
    present++;
  }
  if (present !== 2 || absent !== 1) { return 3; }
  print(42);
  return 42;
}
