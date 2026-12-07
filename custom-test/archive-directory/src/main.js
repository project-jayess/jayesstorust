import * as archive from "jayess:archive";
import { waitSync } from "jayess:async";
import { print } from "jayess:console";
import { createDirectoriesSync, existsSync, readTextSync, removeRecursiveSync, writeTextSync } from "jayess:fs";

function main() {
  if (existsSync("archive-tree-probe")) { return 1; }
  createDirectoriesSync("archive-tree-probe/source/sub");
  createDirectoriesSync("archive-tree-probe/source/empty");
  writeTextSync("archive-tree-probe/source/sub/file.txt", "hello");
  const packed = waitSync(archive.createTarFromDirectory("archive-tree-probe/source", null));
  const count = waitSync(archive.extractTarToDirectory(packed, "archive-tree-probe/target", null));
  if (count !== 3 || !existsSync("archive-tree-probe/target/empty") ||
      readTextSync("archive-tree-probe/target/sub/file.txt") !== "hello") { return 2; }
  const collision = archive.createTar([{ path: "new/first.txt", text: "new" }, { path: "sub/file.txt", text: "replacement" }]);
  try { archive.extractTarToDirectorySync(collision, "archive-tree-probe/target"); return 3; } catch (message) {}
  if (existsSync("archive-tree-probe/target/new") ||
      readTextSync("archive-tree-probe/target/sub/file.txt") !== "hello") { return 4; }
  removeRecursiveSync("archive-tree-probe");
  print(42);
  return 42;
}
