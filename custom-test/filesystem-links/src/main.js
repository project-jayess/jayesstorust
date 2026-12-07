import * as fs from "jayess:fs";
import * as background from "jayess:fs/background";
import { waitSync } from "jayess:async";
import { print } from "jayess:console";
import { startsWith } from "jayess:string";

function main() {
  const linked = fs.lstatSync("linked");
  const followed = fs.statSync("linked");
  if (!linked.exists || !linked.isSymbolicLink || linked.isDirectory || linked.size !== 0) { return 1; }
  if (!followed.exists || !followed.isDirectory) { return 2; }

  const target = fs.readLinkSync("linked");
  const sameTarget = waitSync(background.readLink("linked"));
  if (target !== sameTarget || !fs.existsSync(target)) { return 3; }
  const dangling = waitSync(fs.lstat("dangling"));
  const missing = waitSync(background.lstat("missing"));
  if (!dangling.exists || !dangling.isSymbolicLink || fs.existsSync("dangling")) { return 4; }
  if (missing.exists || missing.isSymbolicLink || missing.size !== 0) { return 5; }
  if (fs.existsSync(waitSync(fs.readLink("dangling")))) { return 6; }

  try {
    fs.readLinkSync("target");
    return 7;
  } catch (message) {
    if (!startsWith(message, "fs.readLinkSync:")) { return 8; }
  }
  print(42);
  return 42;
}
