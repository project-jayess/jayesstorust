import * as fs from "jayess:fs";
import { print } from "jayess:console";

function main() {
  fs.createDirectoriesSync("source/nested/empty");
  fs.writeTextSync("source/nested/file.txt", "é");
  try {
    fs.copyRecursiveSync("source", "source/inside");
    return 1;
  } catch (message) {
    if (fs.existsSync("source/inside")) { return 2; }
  }
  fs.copyRecursiveSync("source", "copy", {});
  if (fs.readTextSync("copy/nested/file.txt") !== "é") { return 3; }
  try {
    fs.copyRecursiveSync("source", "copy");
    return 4;
  } catch (message) {
    if (fs.readTextSync("copy/nested/file.txt") !== "é") { return 5; }
  }
  try {
    fs.removeRecursiveSync(".");
    return 6;
  } catch (message) {
    if (!fs.existsSync("source")) { return 7; }
  }
  const removed = fs.removeRecursiveSync("copy", {});
  if (removed !== 4 || fs.removeRecursiveSync("copy") !== 0) { return 8; }
  if (fs.removeRecursiveSync("source/nested/file.txt") !== 1) { return 9; }
  print(removed);
  return 42;
}
