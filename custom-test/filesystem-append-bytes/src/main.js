import * as fs from "jayess:fs";
import * as background from "jayess:fs/background";
import * as bytes from "jayess:bytes";
import { waitSync } from "jayess:async";
import { print } from "jayess:console";
import { startsWith } from "jayess:string";

function main() {
  const path = "append.bin";
  const chunk = bytes.fromUtf8("x");
  bytes.set(chunk, 0, 255);
  fs.appendBytesSync(path, chunk);

  const deferred = fs.appendBytes(path, chunk);
  if (bytes.length(fs.readBytesSync(path)) !== 1) { return 1; }
  bytes.set(chunk, 0, 0);
  waitSync(deferred);

  bytes.set(chunk, 0, 42);
  const worker = background.appendBytes(path, chunk);
  bytes.set(chunk, 0, 7);
  waitSync(worker);

  const result = fs.readBytesSync(path);
  if (bytes.length(result) !== 3 || bytes.get(result, 0) !== 255 ||
      bytes.get(result, 1) !== 0 || bytes.get(result, 2) !== 42) { return 2; }
  try {
    waitSync(background.appendBytes("missing-parent/append.bin", chunk));
    return 3;
  } catch (message) {
    if (!startsWith(message, "fs.appendBytes:")) { return 4; }
  }
  print(42);
  return 42;
}
