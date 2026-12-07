import { print } from "jayess:console";

function add(a, b, c) { return a + b + c; }

function argumentsFrom(values, counter) {
  counter.calls = counter.calls + 1;
  return values;
}

function mutate(values) {
  values[0] = 99;
  return 3;
}

function select(enabled) {
  if (enabled) { return add; }
  return null;
}

function main() {
  const values = [19, 20];
  const counter = { calls: 0 };
  const score = add(...[], ...argumentsFrom(values, counter), mutate(values));
  if (score !== 42 || values[0] !== 99 || counter.calls !== 1) { return 1; }
  const subtract = (a, b) => a - b;
  if (subtract(...[45, 3]) !== 42) { return 2; }
  const missing = select(false);
  if (missing?.(...argumentsFrom(values, counter), 3) !== null || counter.calls !== 1) { return 3; }
  const present = select(true);
  if (present?.(19, ...[20, 3]) !== 42) { return 4; }
  print(...[score]);
  return score;
}
