import * as math from "jayess:math";
import { isFinite, isInteger, parseFloat, parseInt } from "jayess:number";
import { print } from "jayess:console";

function sample(asNumber) {
  return asNumber ? 7 : "7";
}

function count(value) {
  print(value);
  return value;
}

function main() {
  if (math.abs(-2) !== 2 || math.floor(-1.2) !== -2 || math.ceil(-1.2) !== -1) { return 1; }
  if (math.round(-1.5) !== -2 || math.round(1.5) !== 2) { return 2; }
  if (math.min(count(3), count(-1), count(2)) !== -1 || math.max(7) !== 7) { return 3; }
  if (math.sqrt(-1) !== null || math.sqrt(9) !== 3 || math.pow(2, 3) !== 8) { return 4; }
  if (!isInteger(sample(true)) || isInteger(sample(false)) || isInteger(1.5)) { return 5; }
  if (!isFinite(1.5) || isFinite(1 / 0) || isFinite(0 / 0) || isFinite({ value: 2 })) { return 6; }
  if (parseInt(" \t+42\r\n") !== 42 || parseInt("42px") !== null || parseInt("4e1") !== null) { return 7; }
  if (parseFloat("-.5e2") !== -50 || parseFloat("1e999") !== null || parseFloat("NaN") !== null) { return 8; }
  if (parseFloat("1.5ms") !== null || parseInt("+") !== null || parseFloat("  ") !== null) { return 9; }
  print(42);
  return 42;
}
