import { adjust, borrow, byte_rows, mirror } from "rust:aggregate-probe";
import { fromArray, get, set } from "jayess:bytes";
import { print } from "jayess:console";

function main() {
  const row = ["café", 19];
  const original = [row, ["京都", 21]];
  const changed = adjust(original);
  const copied = borrow(changed);
  row[0] = "replacement";

  var total = 0;
  for (const [label, value] of copied) {
    if (label !== "café!" && label !== "京都!") { return 1; }
    total = total + value;
  }
  if (total !== 42 || row[1] !== 19) { return 2; }

  const options = mirror([[10, 11], null, [10, 11]]);
  var missing = 0;
  var sum = 0;
  for (const pair of options) {
    if (pair === null) { missing++; }
    else { sum = sum + pair[0] + pair[1]; }
  }
  if (missing !== 1 || sum !== 42) { return 3; }
  const bytes = fromArray([42, 255]);
  const buffers = byte_rows([bytes, null]);
  set(bytes, 0, 0);
  missing = 0;
  sum = 0;
  for (const buffer of buffers) {
    if (buffer === null) { missing++; }
    else {
      if (buffer === bytes || get(buffer, 1) !== 255) { return 4; }
      sum = sum + get(buffer, 0);
    }
  }
  if (missing !== 1 || sum !== 42) { return 5; }
  try { byte_rows([fromArray([1])]); return 6; }
  catch (message) {
    if (message !== "Rust fixed byte array requires exactly 2 bytes") { return 7; }
  }
  print(total);
  return 42;
}
