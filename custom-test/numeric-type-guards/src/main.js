import { isFinite, isInteger } from "jayess:number";
import { print } from "jayess:console";

function mixed(mode, number) {
  if (mode === 0) { return null; }
  return mode === 1 ? number : "text";
}

function integerSum(mode, number) {
  const value = mixed(mode, number);
  if (isInteger(value) && value > 0) { return value + 1; }
  if (isFinite(value)) { return value - 1; }
  return 0;
}

function main() {
  if (integerSum(0, 41) !== 0 || integerSum(2, 41) !== 0) { return 1; }
  if (integerSum(1, 1.5) !== 0.5 || integerSum(1, 1 / 0) !== 0) { return 2; }
  const result = integerSum(1, 41);
  print(result);
  return result;
}
