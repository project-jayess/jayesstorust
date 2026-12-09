import { first } from "./left.js";
import { second } from "./right.js";
import { order } from "./config.js";
import { resolved } from "jayess:async";
import { print } from "jayess:console";

const total = await resolved(first + second);

function main() {
  if (order !== "ABCD") { return 1; }
  print(total);
  return total;
}
