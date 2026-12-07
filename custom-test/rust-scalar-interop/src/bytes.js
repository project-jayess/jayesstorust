import { append_byte, tail_bytes, optional_bytes, first_byte } from "rust:scalar-probe";
import * as bytes from "jayess:bytes";
import { print } from "jayess:console";

function change(source) {
  bytes.set(source, 0, 42);
  return 0;
}

function main() {
  const source = bytes.fromArray([255, 0]);
  const copied = tail_bytes(append_byte(source));
  if (!bytes.equals(copied, bytes.fromArray([0, 42]))) { return 1; }
  if (bytes.length(source) !== 2 || bytes.get(source, 0) !== 255) { return 2; }
  const tail = tail_bytes(source);
  bytes.set(source, 1, 7);
  if (bytes.get(tail, 0) !== 0) { return 3; }
  const optional = optional_bytes(source);
  if (optional === null || optional_bytes(null) !== null) { return 4; }
  if (!bytes.equals(optional, bytes.fromArray([255, 7]))) { return 5; }
  if (first_byte(source, change(source)) !== 42) { return 6; }
  print(42);
  return 42;
}
