import { print } from "jayess:console";
import { cooperate } from "./cooperation.js";
import { cancelHandler } from "./cancellation.js";

function main() {
  if (!cooperate()) { return 1; }
  if (!cancelHandler()) { return 2; }
  print(42);
  return 42;
}
