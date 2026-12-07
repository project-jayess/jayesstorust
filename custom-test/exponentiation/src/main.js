import { print } from "jayess:console";
import { pow } from "jayess:math";

function next(counter) {
  counter.value = counter.value + 1;
  return counter.value;
}

function main() {
  const counter = { value: 1 };
  const power = (base, exponent) => base ** exponent;
  if (2 ** 3 ** 2 !== 512 || 2 * 3 ** 2 !== 18) { return 1; }
  if ((-2) ** 2 !== 4 || -(2 ** 2) !== -4 || 2 ** -1 !== 0.5) { return 2; }
  if (next(counter) ** next(counter) !== 8 || counter.value !== 3) { return 3; }
  const score = power(2, 5) + pow(10, 1);
  print(score);
  return score;
}
