import * as clipboard from "jayess:clipboard";
import { print } from "jayess:console";
import { argv } from "jayess:process";
import { startsWith } from "jayess:string";

function main() {
  for (const arg of argv()) {
    if (arg === "--replace-and-clear") {
      clipboard.writeText("Jayess clipboard probe é");
      const written = clipboard.readText();
      clipboard.clear();
      if (written !== "Jayess clipboard probe é" || clipboard.readText() !== null) { return 1; }
      print(42);
      return 42;
    }
  }
  try {
    clipboard.readText();
  } catch (message) {
    if (!startsWith(message, "clipboard.readText: ")) { return 2; }
  }
  print(42);
  return 42;
}
