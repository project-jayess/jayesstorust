import * as bytes from "jayess:bytes";
import { isBytes as hasBytes } from "jayess:bytes";
import { print } from "jayess:console";

function variant(mode) {
  if (mode === 0) { return null; }
  return mode === 1 ? bytes.fromArray([42]) : "text";
}

function examine(mode) {
  const value = variant(mode);
  if (bytes.isBytes(value) && bytes.length(value) === 1) { return bytes.get(value, 0); }
  if (hasBytes(value)) { return 1; }
  if (value === null) { return 0; }
  if (bytes.length(bytes.fromUtf8(value)) === 4) { return 2; }
  return 3;
}

function main() {
  const result = examine(1);
  if (result !== 42 || examine(0) !== 0 || examine(2) !== 2) { return 1; }
  print(result);
  return result;
}
