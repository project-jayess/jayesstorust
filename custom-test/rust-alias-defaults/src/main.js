import { default_row, override_row, duplicate, label } from "rust:defaults-probe";
import { mutable, snapshot } from "jayess:array";
import { print } from "jayess:console";

function main() {
  if (!override_row([true, false, true]) || label("終") !== "終") { return 1; }
  const [first, tail] = duplicate([19, snapshot(mutable([23]))]);
  var sum = first;
  for (const value of tail) { sum = sum + value; }
  const score = default_row([20, 22]);
  if (score !== sum) { return 2; }
  print(score);
  return score;
}
