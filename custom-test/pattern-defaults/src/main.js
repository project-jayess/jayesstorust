var calls = 0;

function tick() {
  calls = calls + 1;
  return calls;
}

import { print } from "jayess:console";

function main() {
  const result = probe();
  print(result);
  return result;
}

function probe() {
  const [base = 5, { value: next = base + 1 }, ...tail] = [null, {}, 20, 6];
  const { name, ...rest } = { name: "example", extra: 4 };
  const [kept = tick()] = [9];
  var first = 0;
  var second = 0;
  [first, second = first + 1] = [1, null];
  ({ second = first + second } = {});
  return base + next + tail[0] + tail[1] + rest.extra + second + calls - 2;
}
