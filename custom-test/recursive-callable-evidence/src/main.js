import { print } from "jayess:console";

function increment(value) { return value + 1; }
function read(record) { return record?.score ?? 39; }

function optional(depth) {
  const step = depth > 0 ? increment : null;
  return { score: step?.(read(optional(depth - 1))) };
}

function direct(depth) {
  const previous = depth > 0 ? (() => direct(depth - 1)) : null;
  const step = increment;
  return { score: step(read(previous?.())) };
}

function main() {
  const a = optional(3);
  const b = direct(2);
  if (a.score !== 42 || b.score !== 42) { return 1; }
  print(42);
  return 42;
}
