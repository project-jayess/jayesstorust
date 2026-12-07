import * as thread from "jayess:thread";
import { print } from "jayess:console";

function calculate(left, right) {
  thread.sleep(1);
  return left * right;
}

function main() {
  const a = thread.spawn(calculate, [6, 4]);
  const b = thread.spawn(calculate, [6, 3]);
  const score = thread.join(a) + thread.join(b);
  if (score !== 42 || thread.hardwareConcurrency() < 1 || !thread.currentId()) { return 1; }
  print(score);
  return score;
}
