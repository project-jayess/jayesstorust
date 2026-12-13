import { statSync } from "jayess:fs";
import { dirname, join } from "jayess:path";

export function nearestFile(entry, name) {
  var directory = dirname(entry);
  while (true) {
    const filename = join(directory, name);
    if (statSync(filename).isFile) { return filename; }
    const parent = dirname(directory);
    if (parent === directory) { return ""; }
    directory = parent;
  }
  return "";
}
