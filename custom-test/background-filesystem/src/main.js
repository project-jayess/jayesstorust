import * as background from "jayess:fs/background";
import { existsSync } from "jayess:fs";
import { waitSync } from "jayess:async";
import { equals, fromArray, set } from "jayess:bytes";
import { print } from "jayess:console";
import { sleep } from "jayess:thread";

function main() {
  const root = "jayess-background-fs";
  const file = "jayess-background-fs/data.bin";
  if (existsSync(root)) { return 1; }
  waitSync(background.createDirectories(root));
  const payload = fromArray([42, 255]);
  const pending = background.writeBytes(file, payload);
  set(payload, 0, 0);
  var attempts = 0;
  while (!existsSync(file) && attempts < 500) {
    sleep(10);
    attempts = attempts + 1;
  }
  if (!existsSync(file)) { return 2; }
  waitSync(pending);
  if (!equals(waitSync(background.readBytes(file)), fromArray([42, 255]))) { return 3; }
  const entries = waitSync(background.walk(root, {}));
  var entriesFound = 0;
  for (const entry of entries) {
    if (entry.relativePath === "data.bin") { entriesFound = entriesFound + 1; }
  }
  if (entriesFound !== 1 || waitSync(background.removeRecursive(root, {})) !== 2) { return 4; }
  try { waitSync(background.readText(file)); return 5; } catch (message) {}
  print(42);
  return 42;
}
