import { borrowed, borrowed_buffers, borrowed_option, boxed_option, optional_box, update } from "rust:box-probe";
import { fromArray, get, set } from "jayess:bytes";
import { print } from "jayess:console";

function main() {
  const [label, [first, second]] = update(["é", [19, 23]]);
  if (label !== "é" || first !== 23 || second !== 19 || borrowed("終") !== "終") { return 1; }
  if (boxed_option(null) !== null || boxed_option(42) !== 42 || optional_box(null) !== null) { return 2; }
  const flags = optional_box([true, false, true]);
  if (flags === null) { return 3; }
  var count = 0;
  for (const flag of flags) { if (flag) { count = count + 1; } }
  if (count !== 2) { return 4; }
  if (borrowed_option(42) !== 42 || borrowed_option(null) !== null) { return 5; }
  const bytes = fromArray([42, 255]);
  const buffers = borrowed_buffers([bytes]);
  set(bytes, 0, 0);
  count = 0;
  for (const buffer of buffers) {
    if (buffer === bytes || get(buffer, 0) !== 42 || get(buffer, 1) !== 255) { return 6; }
    count++;
  }
  if (count !== 1) { return 7; }
  print(first + second);
  return first + second;
}
