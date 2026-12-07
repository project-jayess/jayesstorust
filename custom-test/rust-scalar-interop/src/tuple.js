import { describe_buffer, optional_tuple } from "rust:scalar-probe";
import * as bytes from "jayess:bytes";
import { print } from "jayess:console";

function main() {
  const [length, [present, data], label] = describe_buffer(bytes.fromArray([255, 0]));
  if (length !== 2 || !present || label !== "ready" || bytes.get(data, 0) !== 255) { return 1; }
  const single = optional_tuple(true);
  if (single === null || optional_tuple(false) !== null) { return 2; }
  const [score] = single;
  try {
    describe_buffer(bytes.fromArray([]));
    return 3;
  } catch (message) {
    if (message !== "empty buffer") { return 4; }
  }
  print(score);
  return score;
}
