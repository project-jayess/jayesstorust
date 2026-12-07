import { exact, index, too_large, too_negative } from "rust:wide-probe";
import { print } from "jayess:console";

function main() {
  const [negative, positive] = exact([-9007199254740991, 9007199254740991]);
  if (negative !== -9007199254740991 || positive !== 9007199254740991) { return 1; }
  try { exact([0, 9007199254740992]); return 2; } catch (message) {
    if (message !== "Rust u64 argument requires a safe integer in range") { return 3; }
  }
  try { index(-1, 0); return 4; } catch (message) {
    if (message !== "Rust usize argument requires a safe integer in range") { return 5; }
  }
  try { too_large(); return 6; } catch (message) {
    if (message !== "Rust u64 result is outside the Jayess safe integer range") { return 7; }
  }
  try { too_negative(); return 8; } catch (message) {
    if (message !== "Rust i64 result is outside the Jayess safe integer range") { return 9; }
  }
  const result = index(45, -3);
  if (result === null || index(null, 0) !== null) { return 10; }
  print(result);
  return result;
}
