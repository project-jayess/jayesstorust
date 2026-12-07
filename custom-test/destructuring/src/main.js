const { initial } = { initial: 20 };
var calls = 0;

function pair() {
  calls = calls + 1;
  return [{ count: initial }, 500, 20];
}

import { print } from "jayess:console";

function main() {
  const result = probe();
  print(result);
  return result;
}

function probe() {
  var [{ count: left }, , right, missing] = pair();
  left = left + 1;
  if (missing === null) {
    return left + right + calls;
  }
  return 0;
}
