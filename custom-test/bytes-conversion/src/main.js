import * as bytes from "jayess:bytes";
import * as array from "jayess:array";
import { print } from "jayess:console";

function variant(index, data) {
  if (index === 0) { return null; }
  return index === 1 ? data : "text";
}

function main() {
  const input = array.mutable([0, 255, 42]);
  const value = bytes.fromArray(input);
  const snapshot = bytes.toArray(value);
  bytes.set(value, 2, 7);
  const copy = bytes.fromArray(snapshot);
  if (!bytes.equals(copy, bytes.fromArray([0, 255, 42])) || bytes.length(bytes.fromArray([])) !== 0) { return 1; }
  if (bytes.isBytes(variant(0, copy)) || !bytes.isBytes(variant(1, copy)) || bytes.isBytes(variant(2, copy))) { return 2; }
  try {
    bytes.fromArray([0, 42.5]);
    return 3;
  } catch (message) {
    if (message === "") { return 4; }
  }
  print(bytes.get(copy, 2));
  return 42;
}
