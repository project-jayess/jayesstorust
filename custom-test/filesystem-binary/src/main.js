import * as bytes from "jayess:bytes";
import * as fs from "jayess:fs";
import { print } from "jayess:console";

function main() {
  const source = bytes.fromUtf8("é");
  if (bytes.length(source) !== 2 || bytes.toUtf8(source) !== "é") { return 1; }
  const alias = bytes.set(source, 0, 255);
  bytes.set(alias, 1, 0);
  if (source !== alias) { return 2; }
  fs.writeBytesSync("jayess-binary-probe.bin", source);
  const copy = fs.readBytesSync("jayess-binary-probe.bin");
  if (source === copy || !bytes.equals(source, copy) || bytes.get(copy, 1) !== 0) { return 3; }
  try {
    bytes.toUtf8(copy);
    return 4;
  } catch (message) {
    if (message === "") { return 5; }
  }
  print(bytes.get(copy, 0));
  return 42;
}
