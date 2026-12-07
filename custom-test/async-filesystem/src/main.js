import * as fs from "jayess:fs";
import { waitSync } from "jayess:async";
import { print } from "jayess:console";

async function verify(root, file, copy) {
  await fs.createDirectories(root);
  const pending = fs.writeText(file, "é");
  if (await fs.exists(file)) { return 1; }
  await pending;
  await fs.copyRecursive(root, copy, {});
  const text = await fs.readText(file);
  const info = await fs.stat(file);
  const entries = await fs.walk(copy, {});
  var count = 0;
  for (const entry of entries) {
    if (entry.relativePath === "data.txt") { count = count + 1; }
  }
  if (text !== "é" || info.size !== 2 || count !== 1) { return 2; }
  if (await fs.removeRecursive(copy, {}) !== 2 || await fs.removeRecursive(root) !== 2) { return 3; }
  try { await fs.readText(file); return 4; } catch (message) {
    if (message === "") { return 5; }
  }
  print(42);
  return 42;
}

function main() {
  const root = "jayess-async-files";
  const copy = "jayess-async-copy";
  if (fs.existsSync(root) || fs.existsSync(copy)) { return 6; }
  return waitSync(verify(root, "jayess-async-files/data.txt", copy));
}
