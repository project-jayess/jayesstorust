import * as fs from "jayess:fs";
import * as background from "jayess:fs/background";
import * as bytes from "jayess:bytes";
import { get } from "jayess:array";
import { waitSync } from "jayess:async";
import { print } from "jayess:console";
import { join } from "jayess:path";
import { argv } from "jayess:process";

function main() {
  const root = get(argv(), 1) ?? "temp/standalone-file-data";
  fs.createDirectoriesSync(root);
  const path = join(root, "probe.bin");
  const data = bytes.fromArray([255]);
  fs.writeBytesSync(path, data);
  fs.appendBytesSync(path, bytes.fromArray([0]));
  const later = fs.appendBytes(path, data);
  if (bytes.length(fs.readBytesSync(path)) !== 2) { return 1; }
  bytes.set(data, 0, 42);
  waitSync(later);
  const worker = background.appendBytes(path, data);
  bytes.set(data, 0, 7);
  waitSync(worker);
  if (!bytes.equals(waitSync(background.readBytes(path)), bytes.fromArray([255, 0, 42, 42]))) { return 2; }
  try { waitSync(background.readText(path)); return 3; } catch (reason) {}

  const text = join(root, "probe.txt");
  waitSync(fs.writeText(text, "jay"));
  waitSync(background.appendText(text, "ess"));
  if (waitSync(fs.readText(text)) !== "jayess") { return 4; }
  print(42);
  return 42;
}
