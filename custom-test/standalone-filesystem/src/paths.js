import * as fs from "jayess:fs";
import * as background from "jayess:fs/background";
import { waitSync } from "jayess:async";
import { get } from "jayess:array";
import { join } from "jayess:path";

export function paths(root) {
  const directory = join(root, "paths");
  waitSync(fs.createDirectories(directory));
  const first = join(directory, "alpha.txt");
  const second = join(directory, "beta.txt");
  const later = fs.copy(first, second);
  fs.writeTextSync(first, "é");
  waitSync(later);
  if (fs.readTextSync(second) !== "é" || !waitSync(background.exists(second))) { return false; }
  waitSync(background.copy(second, second));
  const info = waitSync(background.stat(second));
  if (!info.exists || !info.isFile || info.size !== 2) { return false; }
  const names = waitSync(background.list(directory));
  if (get(names, 0) !== "alpha.txt" || get(names, 1) !== "beta.txt") { return false; }
  const moved = join(directory, "moved.txt");
  waitSync(fs.rename(second, moved));
  if (fs.existsSync(second) || !waitSync(fs.lstat(moved)).isFile) { return false; }
  if (waitSync(background.realPath(moved)) !== fs.realPathSync(moved)) { return false; }
  waitSync(background.remove(moved));
  return !waitSync(fs.exists(moved));
}
