import { get, mutable, push } from "jayess:array";
import { print } from "jayess:console";
import { realPathSync } from "jayess:fs";
import { join } from "jayess:path";
import { argv } from "jayess:process";
import { desktopArtifact } from "./compiler/desktop-artifact.js";

function main() {
  const args = mutable([""]);
  for (const arg of argv()) { push(args, arg); }
  const entry = get(args, 2) ?? "";
  if (entry === "") { return 2; }
  const root = realPathSync(entry);
  const result = desktopArtifact(root, join(root, "viewer-1.2.3"), join(root, "icons"), "@demo/viewer");
  print(result.bundlePath ?? result.desktopPath ?? "");
  print(result.iconPath ?? "");
  return 42;
}
