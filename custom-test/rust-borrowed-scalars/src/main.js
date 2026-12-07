import { count, enabled, scalar, wide } from "rust:scalar-probe";
import { print } from "jayess:console";

function main() {
  if (!enabled() || scalar("😀") !== "😀" || count(null) !== null) { return 1; }
  try { count(32768); return 2; } catch (message) {
    if (message !== "Rust i16 argument requires a whole number in range") { return 3; }
  }
  try { wide(); return 4; } catch (message) {
    if (message !== "Rust u128 result is outside the Jayess safe integer range") { return 5; }
  }
  const result = count(42);
  if (result === null) { return 6; }
  print(result);
  return result;
}
