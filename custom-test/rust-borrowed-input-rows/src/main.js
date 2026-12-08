import { echo_rows, score_boxed, score_slice } from "rust:borrowed-input-rows";
import { fromArray, get, set } from "jayess:bytes";
import { print } from "jayess:console";

function main() {
  const input = fromArray([19, 255]);
  const rows = echo_rows([null, ["café", [["京都", null], input], 23]]);
  set(input, 0, 0);
  var missing = 0;
  var score = 0;
  for (const row of rows) {
    if (row === null) { missing++; continue; }
    const [label, name, bytes, amount] = row;
    if (label !== "café" || name !== "京都" || bytes === input || get(bytes, 1) !== 255) { return 1; }
    score = score + (get(bytes, 0) ?? 0) + amount;
  }
  if (missing !== 1 || score !== 42) { return 2; }
  const entries = [[fromArray([19]), [10, 13]]];
  if (score_boxed(entries) !== 42 || score_slice(entries) !== 42 || score_boxed(null) !== 0) { return 3; }
  try { echo_rows([["bad", [["zero\u0000byte", null], input], 0]]); return 4; }
  catch (message) {
    if (message !== "Rust C string input contains a NUL byte") { return 5; }
  }
  print(score);
  return score;
}
