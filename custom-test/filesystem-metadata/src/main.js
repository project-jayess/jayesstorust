import * as fs from "jayess:fs";
import { print } from "jayess:console";

function main() {
  fs.createDirectoriesSync("samples");
  fs.writeTextSync("samples/from.txt", "é");
  fs.writeTextSync("samples/to.txt", "previous content");
  fs.copySync("samples/from.txt", "samples/to.txt");
  fs.copySync("samples/to.txt", "samples/to.txt");
  const file = fs.statSync("samples/to.txt");
  const directory = fs.statSync("samples");
  const missing = fs.statSync("samples/missing");
  if (fs.readTextSync("samples/to.txt") !== "é") { return 1; }
  if (!file.exists || !file.isFile || file.isDirectory || file.size !== 2) { return 2; }
  if (!directory.exists || directory.isFile || !directory.isDirectory || directory.size !== 0) { return 3; }
  if (missing.exists || missing.isFile || missing.isDirectory || missing.size !== 0) { return 4; }
  try {
    fs.copySync("samples/missing", "samples/to.txt");
    return 5;
  } catch (message) {
    if (message === "" || fs.readTextSync("samples/to.txt") !== "é") { return 6; }
  }
  print(file.size);
  return 42;
}
