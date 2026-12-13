import * as fs from "jayess:fs";
import * as background from "jayess:fs/background";
import { waitSync } from "jayess:async";
import { get, length } from "jayess:array";
import { join } from "jayess:path";

export function tree(root) {
  const source = join(root, "probe-tree");
  const copy = join(root, "probe-copy");
  fs.createDirectorySync(source);
  fs.createDirectorySync(join(source, "empty"));
  fs.writeTextSync(join(source, "answer.txt"), "42");
  waitSync(background.copyRecursive(source, copy, {}));
  const names = waitSync(fs.walk(copy));
  const first = get(names, 0);
  const second = get(names, 1);
  if (length(names) !== 2 || first.relativePath !== "answer.txt" || first.type !== "file" ||
    second.relativePath !== "empty" || second.type !== "directory") { return false; }
  if (fs.readTextSync(first.path) !== "42") { return false; }
  const workerCount = waitSync(background.removeRecursive(copy, {}));
  const localCount = fs.removeRecursiveSync(source);
  return workerCount === 3 && localCount === 3 && waitSync(fs.removeRecursive(source)) === 0;
}
