import { boxed_rows, copy_pair, pinned_rows, slice_rows } from "rust:pointer-rows";
import { equals, fromArray, set } from "jayess:bytes";
import { print } from "jayess:console";

function checkPointerRows() {
  const bytes = fromArray([42, 255]);
  const [label, copy] = copy_pair(["café", bytes]);
  const rows = pinned_rows([["café", bytes], null, ["東京", bytes]]);
  set(bytes, 0, 0);
  if (label !== "café" || !equals(copy, fromArray([42, 255]))) { return false; }

  var index = 0;
  for (const row of rows) {
    if (row === null) {
      if (index !== 1) { return false; }
    } else {
      const [name, data] = row;
      if (name !== (index === 0 ? "café" : "東京") || !equals(data, copy)) { return false; }
    }
    index = index + 1;
  }
  return index === 3;
}

function main() {
  if (!checkPointerRows()) { return 1; }
  const expected = ["al", "pha", "b", "e", "ta"];
  var index = 0;
  for (const item of boxed_rows(["al", "pha"])) {
    if (item !== expected[index]) { return 2; }
    index = index + 1;
  }
  for (const _ of boxed_rows(null)) { return 3; }
  for (const row of slice_rows([["b", "e"], ["ta"]])) {
    for (const item of row) {
      if (item !== expected[index]) { return 4; }
      index = index + 1;
    }
  }
  if (index !== 5) { return 5; }
  print(42);
  return 42;
}
