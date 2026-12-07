var calls = 0;

function tick() {
  calls = calls + 1;
  return calls;
}

function identity(value) {
  return value;
}

function score({ count }, bonus = count + 1, ...others) {
  const [first = 0, last = 0] = others;
  return bonus + first + last;
}

import { print } from "jayess:console";

function main() {
  const result = probe();
  print(result);
  return result;
}

function probe() {
  const label = identity("items");
  const value = identity(20, tick());
  const missing = identity();
  if (label === "items" && missing === null) {
    return score({ count: 5 }, null, 7, 8) + value + calls;
  }
  return 0;
}
