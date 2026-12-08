import { print } from "jayess:console";
import { checkAssignments } from "./assignments.js";
import { checkDeclarations } from "./declarations.js";
import { checkLoops } from "./loops.js";

function main() {
  if (!checkDeclarations()) { return 1; }
  if (!checkAssignments()) { return 2; }
  if (!checkLoops()) { return 3; }
  print(42);
  return 42;
}
