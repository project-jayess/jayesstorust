import { fixed, narrow, optional } from "rust:float-probe";
import { print } from "jayess:console";

function main() {
  if (narrow(16777217) !== 16777216 || narrow(1e39) !== 1 / 0) { return 1; }
  if (1 / narrow(-1e-50) !== -1 / 0) { return 2; }
  const nan = narrow(0 / 0);
  if (nan === nan) { return 3; }
  const [first, second] = fixed([19.25, 22.75]);
  if (first !== 19.25 || second !== 22.75) { return 4; }
  var sum = 0;
  var missing = 0;
  for (const item of optional([first, null, second])) {
    if (item === null) { missing = missing + 1; }
    else { sum = sum + item; }
  }
  if (missing !== 1 || sum !== 42) { return 5; }
  print(sum);
  return sum;
}
