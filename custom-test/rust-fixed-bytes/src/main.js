import * as bytes from "jayess:bytes";
import { print } from "jayess:console";
import { echo, empty, reverse } from "rust:packet-probe";

function main() {
  const packet = bytes.fromArray([0, 255, 128]);
  const copied = echo(packet, bytes.set(packet, 0, 42));
  bytes.set(packet, 0, 0);
  if (!bytes.equals(copied, bytes.fromArray([42, 255, 128]))) { return 1; }
  const reversed = reverse(copied);
  if (reversed === null || !bytes.equals(reversed, bytes.fromArray([128, 255, 42]))) { return 2; }
  if (reverse(null) !== null || bytes.length(empty()) !== 0) { return 3; }
  try {
    reverse(empty());
    return 4;
  } catch (message) {
    if (message !== "Rust fixed byte array requires exactly 3 bytes") { return 5; }
  }
  const result = bytes.get(reversed, 2);
  print(result);
  return result;
}
