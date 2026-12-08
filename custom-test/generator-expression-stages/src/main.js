import { checkEager } from "./eager.js";
import { checkControl } from "./control.js";
import { print } from "jayess:console";

function main() {
  if (!checkEager()) { return 1; }
  if (!checkControl()) { return 2; }
  print(42);
  return 42;
}
