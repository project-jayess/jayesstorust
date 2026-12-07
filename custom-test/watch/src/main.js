import * as watch from "jayess:watch";
import { print } from "jayess:console";
import { createDirectoriesSync, existsSync, removeRecursiveSync, removeSync, writeTextSync } from "jayess:fs";
import { endsWith } from "jayess:string";

function main() {
  if (existsSync("watch-probe")) { return 1; }
  createDirectoriesSync("watch-probe");
  const directory = watch.watch("watch-probe", {});
  const file = watch.watch("watch-probe/a.txt");
  if (!watch.isWatcher(directory) || watch.isWatcher("watch-probe")) { return 2; }
  writeTextSync("watch-probe/z.txt", "z");
  writeTextSync("watch-probe/a.txt", "a");
  var count = 0;
  for (const event of watch.poll(directory)) {
    if (event.type !== "create") { return 3; }
    if (count === 0 && !endsWith(event.path, "/a.txt")) { return 4; }
    if (count === 1 && !endsWith(event.path, "/z.txt")) { return 5; }
    count = count + 1;
  }
  if (count !== 2) { return 6; }
  for (const event of watch.poll(file)) {
    if (event.type !== "create") { return 7; }
    count = count + 1;
  }
  writeTextSync("watch-probe/a.txt", "larger");
  removeSync("watch-probe/z.txt");
  for (const event of watch.poll(directory)) {
    if (count === 3 && event.type !== "modify") { return 8; }
    if (count === 4 && event.type !== "remove") { return 9; }
    count = count + 1;
  }
  if (count !== 5) { return 10; }
  for (const event of watch.poll(directory)) { return 11; }
  watch.close(directory);
  watch.close(file);
  removeRecursiveSync("watch-probe");
  try { watch.poll(directory); return 12; } catch (message) {}
  print(42);
  return 42;
}
