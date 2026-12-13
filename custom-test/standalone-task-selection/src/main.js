import { print } from "jayess:console";
import { checksSelection } from "./select.js";
import { checksControl } from "./control.js";

function main() {
  if (!checksSelection() || !checksControl()) { return 1; }
  print(42);
  return 42;
}
