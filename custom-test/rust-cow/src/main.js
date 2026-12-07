import { append, borrow_text, borrowed, borrowed_bytes, borrowed_text, maybe_text } from "rust:cow-probe";
import { get, length, set } from "jayess:bytes";
import { print } from "jayess:console";

function main() {
  const input = borrowed();
  const text = input[0];
  const bytes = input[1];
  if (text !== "é" || get(bytes, 0) !== 1) { return 1; }
  const result = append([maybe_text(true), bytes]);
  const changed = result[1];
  if (result[0] !== "é" || get(changed, 2) !== 42 || length(bytes) !== 2) { return 2; }
  set(bytes, 0, 9);
  if (get(changed, 0) !== 1) { return 3; }
  try { append([maybe_text(false), bytes]); return 4; }
  catch (message) { if (message !== "missing text") { return 5; } }
  if (borrowed_text() !== "京都" || borrow_text("é") !== "é" || borrowed_bytes(null) !== null) { return 6; }
  const copy = borrowed_bytes(changed);
  if (copy === null) { return 7; }
  set(changed, 2, 0);
  if (get(copy, 2) !== 42) { return 8; }
  print(42);
  return 42;
}
