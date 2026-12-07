import * as fs from "jayess:fs";
import { print } from "jayess:console";

function main() {
  fs.createDirectoriesSync("tree/sub");
  fs.writeTextSync("tree/z.txt", "z");
  fs.writeTextSync("tree/sub/a.txt", "a");
  var count = 0;
  for (const entry of fs.walkSync("tree", {})) {
    const expected = count === 0 ? "sub" : (count === 1 ? "sub/a.txt" : "z.txt");
    if (entry.relativePath !== expected || !fs.existsSync(entry.path)) { return 1; }
    if (entry.type !== (count === 0 ? "directory" : "file")) { return 2; }
    print(entry.relativePath);
    count = count + 1;
  }
  if (count !== 3) { return 3; }
  try {
    fs.walkSync("tree/..");
    return 4;
  } catch (message) {
    if (message === "") { return 5; }
  }
  return 42;
}
