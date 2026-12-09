import { Bonus, state } from "./score.js";
import { print } from "jayess:console";
import { checkMethods } from "./check-methods.js";

function main() {
  const first = new Bonus();
  const second = new Bonus();
  if (state() !== 12342 || second.result !== 42) { return 1; }
  if (first.left !== 19 || first.right !== null || first.before !== null || first.after !== 23) { return 2; }
  var names = "";
  for (const key in first) { names = `${names}/${key}`; }
  if (names !== "/left/total/after/result") { return 3; }
  first.left = 20;
  if (first["left"] !== 20 || second.left !== 19) { return 4; }
  if (!checkMethods()) { return 5; }
  print(first.result);
  return first.result;
}
