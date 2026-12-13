import { print } from "jayess:console";
import { checkEntry } from "./entry.js";
import { checkModes } from "./modes.js";
import { checkRange } from "./range.js";

function main() {
  checkRange();
  checkModes();
  checkEntry();
  print("Calendar modes, bounds, themes, and typed entry passed.");
  return 42;
}
