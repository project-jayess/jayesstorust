import { borrowed, boxed, invalid, reverse } from "rust:int-sequence";
import * as array from "jayess:array";
import { print } from "jayess:console";

function main() {
  const source = array.mutable([19, 23]);
  const reversed = reverse(source);
  array.push(source, 100);
  var position = 0;
  for (const item of reversed) {
    if (item !== (position === 0 ? 23 : 19)) { return 1; }
    position = position + 1;
  }
  if (position !== 2) { return 2; }
  const safe = boxed(reversed);
  if (safe === null || boxed(null) !== null) { return 3; }
  var sum = 0;
  for (const item of safe) { sum = sum + item; }
  var missing = 0;
  for (const item of borrowed([null, 4294967295])) {
    if (item === null) { missing = missing + 1; }
    else if (item !== 4294967295) { return 4; }
  }
  if (missing !== 1 || sum !== 42) { return 5; }
  try { reverse([0, 32768]); return 6; } catch (message) {
    if (message !== "Rust i16 argument requires a whole number in range") { return 7; }
  }
  try { invalid(); return 8; } catch (message) {
    if (message !== "Rust u64 result is outside the Jayess safe integer range") { return 9; }
  }
  print(sum);
  return sum;
}
