import { read_optional_tuple } from "rust:scalar-probe";
import * as bytes from "jayess:bytes";
import { print } from "jayess:console";

function nested(mode) {
  const enabled = mode === 3 ? true : null;
  return mode === 1 ? null : [bytes.fromArray([42, 255]), enabled];
}

function input(mode) {
  return mode === 0 ? null : ["ready", nested(mode)];
}

function main() {
  if (read_optional_tuple(null) !== 0 || read_optional_tuple(input(0)) !== 0) { return 1; }
  if (read_optional_tuple(["ready", nested(1)]) !== 1) { return 2; }
  if (read_optional_tuple(input(2)) !== 2) { return 3; }
  const result = read_optional_tuple(input(3));
  print(result);
  return result;
}
