import * as number from "jayess:number";
import { round } from "jayess:math";
import { print } from "jayess:console";

function main() {
  var value = "pending";
  const parsed = number.parseInt("42");
  value = parsed;
  if (value !== 42) { return 1; }
  value = number.parseInt("invalid");
  if (value !== null) { return 2; }
  value = round(41.8);
  if (value !== 42) { return 3; }
  print(value);
  return 42;
}
