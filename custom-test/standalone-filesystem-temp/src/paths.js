import * as fs from "jayess:fs";
import { tempDirectory, tempFile } from "jayess:fs/background";
import { waitSync } from "jayess:async";
import { dirname } from "jayess:path";
import { endsWith, includes, startsWith } from "jayess:string";

function unusedPrefix(root, prefix) {
  for (const entry of fs.listSync(root)) {
    if (startsWith(entry, prefix)) { return false; }
  }
  return true;
}

export function temporaryPaths(key) {
  const create = fs.tempFileSync;
  const initial = create("jayess-probe-file-", ".txt");
  const root = dirname(initial);
  const prefix = `jayess-probe-deferred-${key}-`;
  const pending = fs.tempFile(prefix, ".txt");
  const deferred = unusedPrefix(root, prefix);
  const second = waitSync(pending);
  const third = waitSync(tempFile("jayess-probe-file-", ".txt"));
  const paths = [initial, second, third];
  const dirs = [fs.tempDirectorySync("jayess-probe-dir-"),
    waitSync(fs.tempDirectory("jayess-probe-dir-")), waitSync(tempDirectory("jayess-probe-dir-"))];
  try {
    if (!deferred || initial === third || initial === second) { return false; }
    for (const path of paths) {
      if (dirname(path) !== root || !endsWith(path, ".txt") || fs.readTextSync(path) !== "") { return false; }
    }
    for (const dir of dirs) {
      if (dirname(dir) !== root || !fs.statSync(dir).isDirectory) { return false; }
    }
    return dirs[0] !== dirs[1] && dirs[1] !== dirs[2] && dirs[0] !== dirs[2];
  } finally {
    for (const path of paths) { fs.removeSync(path); }
    for (const dir of dirs) { fs.removeRecursiveSync(dir); }
  }
}

export function invalidName() {
  try { waitSync(tempFile("jayess-probe-", "/escape")); }
  catch (message) { return includes(message, "invalid temporary path prefix or suffix"); }
  return false;
}
