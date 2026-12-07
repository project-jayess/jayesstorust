import { print } from "jayess:console";

function sum(first, ...rest) {
  return first + rest[0] + rest[2];
}

function main() {
  const add = sum;
  const square = (...numbers) => numbers[0] * numbers[0];
  const optional = (...numbers) => numbers[0] ?? 42;
  if (add(10, 12, 0, 20) !== 42 || square(6) !== 36 || optional() !== 42) { return 1; }
  print(42);
  return 42;
}
