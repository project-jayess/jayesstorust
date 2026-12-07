import { appendTextSync, existsSync, readTextSync, writeTextSync } from "jayess:fs";
import { print } from "jayess:console";

function main() {
  try {
    readTextSync("missing/draft.txt");
    return 1;
  } catch (message) {
    if (message === "") { return 2; }
  }
  const file = "jayess-text-probe.txt";
  appendTextSync(file, "discarded");
  writeTextSync(file, "Jayess");
  appendTextSync(file, " → Rust");
  if (!existsSync(file) || existsSync("missing/draft.txt")) { return 3; }
  const text = readTextSync(file);
  print(text);
  return text === "Jayess → Rust" ? 42 : 4;
}
