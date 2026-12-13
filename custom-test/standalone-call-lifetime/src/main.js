import { print } from "jayess:console";
import { temporaryRead } from "./temporary.js";
import { escapingValues } from "./escaping.js";
import { observedExpressions } from "./expressions.js";
import { sharedBinding } from "./shared-binding.js";

function main() {
  if (!temporaryRead() || !escapingValues() || !observedExpressions() || !sharedBinding()) { return 1; }
  print(42);
  return 42;
}
