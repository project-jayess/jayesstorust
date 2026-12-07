import { flip_rows, static_rows } from "rust:borrowed-collections";
import { print } from "jayess:console";

function main() {
  var rows = 0;
  var items = 0;
  for (const row of flip_rows([[null, "終"], null, []])) {
    if (row === null) {
      if (rows !== 1) { return 1; }
    } else {
      for (const item of row) {
        if (rows !== 0 || (item ?? "-") !== (items === 0 ? "終" : "-")) { return 2; }
        items++;
      }
    }
    rows++;
  }
  if (rows !== 3 || items !== 2) { return 3; }
  for (const row of flip_rows(null)) { return 4; }
  for (const row of static_rows([["é", "é"], []])) {
    for (const item of row) {
      if (item !== "é") { return 5; }
      items++;
    }
  }
  if (items !== 3) { return 6; }
  print(42);
  return 42;
}
