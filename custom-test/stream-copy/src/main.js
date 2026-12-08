import { waitSync } from "jayess:async";
import { equals, fromArray } from "jayess:bytes";
import { print } from "jayess:console";
import * as fs from "jayess:fs";
import { copy, copySync } from "jayess:stream";
import { startsWith } from "jayess:string";

function refusesCopy(source, destination) {
  try {
    copySync(source, destination);
    return false;
  } catch (message) {
    return startsWith(message, "stream.copySync: ");
  }
}

function main() {
  const input = "jayess-copy-source.bin";
  const output = "jayess-copy-output.bin";
  const other = "jayess-copy-other.bin";
  if (fs.existsSync(input) || fs.existsSync(output) || fs.existsSync(other)) { return 1; }
  if (!refusesCopy(input, output) || fs.existsSync(output)) { return 2; }

  const payload = fromArray([0, 255, 42, 128]);
  fs.writeBytesSync(input, payload);
  const pending = copy(input, output);
  if (fs.existsSync(output)) { return 3; }
  waitSync(pending);
  if (!equals(fs.readBytesSync(output), payload)) { return 4; }
  if (!refusesCopy(input, input) || !equals(fs.readBytesSync(input), payload)) { return 5; }

  fs.writeTextSync(input, "");
  if (!refusesCopy(input, output) || !equals(fs.readBytesSync(output), payload)) { return 6; }
  copySync(input, other);
  if (fs.readTextSync(other) !== "") { return 7; }
  fs.removeSync(input);
  fs.removeSync(output);
  fs.removeSync(other);
  print(42);
  return 42;
}
