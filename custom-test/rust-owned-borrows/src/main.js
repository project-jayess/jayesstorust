import { label, numbers, packet } from "rust:borrow-probe";
import * as bytes from "jayess:bytes";
import { print } from "jayess:console";

function main() {
  if (label("終") !== "終" || label(null) !== null) { return 1; }
  const input = bytes.fromArray([255, 42]);
  const output = packet(input);
  bytes.set(input, 1, 0);
  if (bytes.get(output, 1) !== 42) { return 2; }
  var sum = 0;
  for (const item of numbers([19, null, 23])) { sum = sum + (item ?? 0); }
  if (sum !== 42) { return 3; }
  print(sum);
  return sum;
}
