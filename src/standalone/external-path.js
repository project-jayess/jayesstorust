import { realPathSync, statSync } from "jayess:fs";
import { slice, startsWith } from "jayess:string";
import { join } from "jayess:array";

export function externalPath(path) {
  const prefix = "\\\\?\\";
  if (!startsWith(path, prefix)) { return path; }
  const tail = slice(path, 4);
  var conventional = "";
  if (startsWith(tail, "UNC\\")) { conventional = join(["\\\\", slice(tail, 4)], ""); }
  else if (slice(tail, 1, 3) === ":\\") { conventional = tail; }
  if (conventional !== "" && statSync(conventional).exists && realPathSync(conventional) === path) { return conventional; }
  return path;
}
