import * as archive from "jayess:archive";
import { waitSync } from "jayess:async";
import { equals, fromArray } from "jayess:bytes";
import { existsSync, removeSync } from "jayess:fs";
import { print } from "jayess:console";

function main() {
  const payload = fromArray([255, 42]);
  const entries = [{ path: "docs", type: "directory" }, { path: "docs/readme.txt", text: "hello", mode: 384, mtime: 42 },
    { path: "data.bin", bytes: payload }];
  const packed = archive.createTar(entries);
  if (!equals(packed, archive.createTar(entries))) { return 1; }
  var count = 0;
  for (const entry of archive.extractTar(packed)) {
    if (count === 0 && (entry.path !== "docs" || entry.type !== "directory" || entry.size !== 0)) { return 2; }
    if (count === 1 && (entry.path !== "docs/readme.txt" || entry.text !== "hello" || entry.mode !== 384 || entry.mtime !== 42)) { return 3; }
    if (count === 2 && (entry.path !== "data.bin" || entry.text !== null || !equals(entry.bytes, payload))) { return 4; }
    count = count + 1;
  }
  if (count !== 3) { return 5; }
  if (existsSync("archive-probe.tar")) { return 6; }
  waitSync(archive.writeTar("archive-probe.tar", entries));
  const fromFile = waitSync(archive.readTar("archive-probe.tar"));
  removeSync("archive-probe.tar");
  for (const entry of fromFile) { count = count + 1; }
  if (count !== 6) { return 7; }
  try { archive.createTar([{ path: "../escape" }]); return 8; } catch (message) {}
  try { archive.createTar([{ path: "duplicate" }, { path: "duplicate" }]); return 9; } catch (message) {}
  try { archive.extractTar(payload); return 10; } catch (message) {}
  print(42);
  return 42;
}
