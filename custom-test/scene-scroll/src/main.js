import { print } from "jayess:console";
import { checkNestedScroll } from "./nested.js";
import { checkCaretFollow } from "./caret.js";
import { checkRepaintCounters } from "./paint.js";

function main() {
  checkNestedScroll();
  checkCaretFollow();
  checkRepaintCounters();
  print(42);
  return 42;
}
