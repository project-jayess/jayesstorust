import { echo_nested, fixed_total, mirror_labels, score_fields } from "rust:borrowed-input-rows";
import { fromArray, get, set } from "jayess:bytes";
import { print } from "jayess:console";

function checkRows() {
  const input = fromArray([19, 255]);
  const zero = fromArray([0, 0]);
  const rows = echo_nested([
    [["café", [23, input]]],
    null,
    [],
    [["京都", [0, zero]], ["ready", [0, zero]]],
  ]);
  set(input, 0, 0);
  var present = 0;
  var missing = 0;
  var count = 0;
  var score = 0;
  for (const row of rows) {
    if (row === null) { missing++; continue; }
    present++;
    for (const [label, [number, bytes]] of row) {
      if (label !== "café" && label !== "京都" && label !== "ready") { return false; }
      if (bytes === input || bytes === zero) { return false; }
      count++;
      score = score + number + (get(bytes, 0) ?? 0);
    }
  }
  return present === 3 && missing === 1 && count === 3 && score === 42;
}

function main() {
  if (!checkRows()) { return 1; }
  var text = "";
  for (const labels of mirror_labels([["4"], [], ["2"]])) {
    for (const label of labels) { text = `${text}${label}`; }
  }
  if (text !== "42") { return 2; }
  if (score_fields([[19, [20]], [null, [3]], [null, []]]) !== 42) { return 3; }
  const total = fixed_total([fromArray([19, 255]), fromArray([23, 0])]);
  try { fixed_total([fromArray([19])]); return 4; }
  catch (message) {
    if (message !== "Rust fixed byte array requires exactly 2 bytes") { return 5; }
  }
  print(total);
  return total;
}
