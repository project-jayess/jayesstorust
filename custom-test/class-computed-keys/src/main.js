import { Score, observedKeys } from "./score.js";
import { print } from "jayess:console";

function main() {
  const first = new Score();
  const second = new Score();
  if (Score["key-order"] !== 124 || observedKeys() !== 1234) { return 1; }
  if (first.initial !== 19 || first.read() !== 19) { return 2; }

  const add = first["add-points"];
  const result = add(Score["double"](11)) + first["#read"]();
  if (result !== 42 || first.read() !== 41 || second.read() !== 19) { return 3; }
  print(result);
  return result;
}
