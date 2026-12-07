import { array, oversized, pair, rows } from "rust:nonzero-probe";
import { print } from "jayess:console";

function main() {
  const result = pair(-1, 43);
  const reversed = array([19, 23]);
  if (result[0] + result[1] !== 42 || reversed[0] + reversed[1] !== 42) { return 1; }
  var count = 0;
  for (const value of rows([null, -42])) {
    if (count === 0 && value !== null || count === 1 && value !== -42) { return 2; }
    count++;
  }
  if (count !== 2) { return 3; }
  try { rows([null, 0]); return 4; }
  catch (error) {
    if (error !== "Rust NonZero<i16> argument requires a nonzero integer") { return 5; }
  }
  try { pair(-1, 256); return 6; }
  catch (error) {
    if (error !== "Rust u8 argument requires a whole number in range") { return 7; }
  }
  try { oversized(); return 8; }
  catch (error) {
    if (error !== "Rust u64 result is outside the Jayess safe integer range") { return 9; }
  }
  print(42);
  return 42;
}
