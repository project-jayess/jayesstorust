import { answer as relative } from "../node_modules/native-nineteen/index.js";
import { answer as left } from "native-nineteen";
import { answer as right } from "native-twentythree";
import { print } from "jayess:console";

function main() {
  if (relative !== left) { return 1; }
  const result = left() + right();
  print(result);
  return result;
}
