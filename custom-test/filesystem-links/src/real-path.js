import * as fs from "jayess:fs";
import * as background from "jayess:fs/background";
import { waitSync } from "jayess:async";
import { isAbsolute } from "jayess:path";
import { print } from "jayess:console";
import { startsWith } from "jayess:string";

function main() {
  const target = fs.realPathSync("./target");
  const metadata = fs.statSync(target);
  if (!isAbsolute(target) || !metadata.isDirectory) { return 1; }
  if (waitSync(fs.realPath("linked")) !== target) { return 2; }
  if (waitSync(background.realPath("./linked/.")) !== target) { return 3; }
  if (fs.realPathSync(target) !== target) { return 4; }
  try {
    waitSync(background.realPath("dangling"));
    return 5;
  } catch (message) {
    if (!startsWith(message, "fs.realPath:")) { return 6; }
  }
  print(42);
  return 42;
}
