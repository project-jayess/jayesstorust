import { edges, echo, maybe } from "rust:integer-probe";
import { print } from "jayess:console";

function rejects(value) {
  try {
    maybe(value);
    return false;
  } catch (message) {
    return message === "Rust i8 argument requires a whole number in range";
  }
}

function main() {
  const [low, high, byte] = edges([-2147483648, 4294967295, 255]);
  if (low !== -2147483648 || high !== 4294967295 || byte !== 255) { return 1; }
  if (maybe(-128) !== -128 || maybe(127) !== 127 || maybe(null) !== null) { return 2; }
  if (!rejects(128) || !rejects(-129) || !rejects(1.5) || !rejects(1 / 0) || !rejects(0 / 0)) { return 3; }
  try {
    edges([0, -1, 0]);
    return 4;
  } catch (message) {
    if (message !== "Rust u32 argument requires a whole number in range") { return 5; }
  }
  const [first, second] = echo([-21, 63]);
  const result = first + second;
  print(result);
  return result;
}
