import * as fs from "jayess:fs";
import { print } from "jayess:console";

function main() {
  fs.createDirectoriesSync("docs/nested");
  fs.createDirectoriesSync("docs/nested");
  fs.writeTextSync("docs/z.txt", "rename me");
  fs.renameSync("docs/z.txt", "docs/a.txt");
  if (fs.existsSync("docs/z.txt") || fs.readTextSync("docs/a.txt") !== "rename me") { return 1; }
  var count = 0;
  for (const name of fs.listSync("docs")) {
    if (name !== (count === 0 ? "a.txt" : "nested")) { return 2; }
    print(name);
    count = count + 1;
  }
  if (count !== 2) { return 2; }
  fs.removeSync("docs/a.txt");
  if (fs.existsSync("docs/a.txt")) { return 3; }
  try {
    fs.listSync("missing");
    return 4;
  } catch (message) {
    if (message === "") { return 5; }
  }
  return 42;
}
