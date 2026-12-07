import * as fs from "jayess:fs";
import * as background from "jayess:fs/background";
import { waitSync } from "jayess:async";
import { print } from "jayess:console";

function main() {
  const directory = fs.tempDirectorySync("jayess-");
  const first = fs.tempFileSync("jayess-", ".txt");
  const second = waitSync(fs.tempFile("jayess-", ".txt"));
  const third = waitSync(background.tempFile("jayess-", ".txt"));
  const info = fs.statSync(directory);
  if (!info.isDirectory || first === second || first === third || second === third) { return 1; }
  if (fs.readTextSync(first) !== "" || fs.readTextSync(second) !== "" || fs.readTextSync(third) !== "") { return 2; }
  fs.writeTextSync(first, "42");
  if (fs.readTextSync(first) !== "42") { return 3; }
  try { fs.tempFileSync("../escape", ".txt"); return 4; }
  catch (message) {}
  try { waitSync(background.tempFile("jayess-", "/escape")); return 5; }
  catch (message) {}
  print(42);
  return 42;
}
