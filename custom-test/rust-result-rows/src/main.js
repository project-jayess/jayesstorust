import { borrowed_rows, checked_rows, fixed_rows } from "rust:result-rows";
import { fromArray, get, set } from "jayess:bytes";
import { print } from "jayess:console";

function checkBorrowed() {
  const bytes = fromArray([23]);
  const rows = borrowed_rows("café", 19, bytes);
  set(bytes, 0, 0);
  var missing = 0;
  var total = 0;
  for (const row of rows) {
    if (row === null) { missing++; continue; }
    const [label, [score, copied]] = row;
    if (label !== "café" || copied === bytes) { return false; }
    total = total + score + (get(copied, 0) ?? 0);
  }
  return missing === 1 && total === 42;
}

function checkFixed() {
  var labels = 0;
  var total = 0;
  for (const [label, [left, right], score] of fixed_rows()) {
    if (label === "静的") {
      labels++;
      total = total + left + right + score;
    }
  }
  return labels === 1 && total === 42;
}

function main() {
  if (!checkBorrowed() || !checkFixed()) { return 1; }
  var total = 0;
  for (const [label, score] of checked_rows(false)) {
    if (label !== "first" && label !== "second") { return 2; }
    total = total + score;
  }
  try { checked_rows(true); return 3; } catch (message) {
    if (message !== "invalid row") { return 4; }
  }
  print(total);
  return total;
}
