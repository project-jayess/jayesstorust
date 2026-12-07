import { rewrite, tail } from "rust:packet-probe";
import * as bytes from "jayess:bytes";
import { print } from "jayess:console";

function main() {
  const packet = bytes.fromArray([0, 255]);
  const alias = packet;
  const snapshot = rewrite(alias);
  if (snapshot === null || rewrite(null) !== null) { return 1; }
  if (bytes.get(packet, 0) !== 42 || bytes.get(snapshot, 1) !== 255) { return 2; }
  bytes.set(packet, 0, 0);
  if (bytes.get(snapshot, 0) !== 42) { return 3; }
  const suffix = tail(packet);
  if (bytes.length(alias) !== 3 || !bytes.equals(suffix, bytes.fromArray([255, 7]))) { return 4; }
  try { rewrite(packet); return 5; } catch (message) {
    if (message !== "Rust fixed byte array requires exactly 2 bytes") { return 6; }
  }
  if (!bytes.equals(packet, bytes.fromArray([0, 255, 7]))) { return 7; }
  const result = bytes.get(snapshot, 0);
  print(result);
  return result;
}
