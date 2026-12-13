import { print } from "jayess:console";
import { checkBatches } from "./batch.js";
import { recover } from "./recovery.js";

function main() {
  if (!checkBatches()) { return 1; }
  const sum = recover();
  print(sum);
  return sum;
}
