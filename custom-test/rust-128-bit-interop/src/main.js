import { echo, optional, overflow_signed, overflow_unsigned } from "rust:integer-probe";
import { print } from "jayess:console";

function main() {
  const [negative, positive] = echo([-9007199254740991, 9007199254740991]);
  if (negative !== -9007199254740991 || positive !== 9007199254740991) { return 1; }
  try { echo([0, -1]); return 2; } catch (message) {
    if (message !== "Rust u128 argument requires a safe integer in range") { return 3; }
  }
  try { echo([9007199254740992, 0]); return 4; } catch (message) {
    if (message !== "Rust i128 argument requires a safe integer in range") { return 5; }
  }
  try { overflow_unsigned(); return 6; } catch (message) {
    if (message !== "Rust u128 result is outside the Jayess safe integer range") { return 7; }
  }
  try { overflow_signed(); return 8; } catch (message) {
    if (message !== "Rust i128 result is outside the Jayess safe integer range") { return 9; }
  }
  var sum = 0;
  for (const number of optional([null, -1, 43])) { sum = sum + (number ?? 0); }
  print(sum);
  return sum;
}
