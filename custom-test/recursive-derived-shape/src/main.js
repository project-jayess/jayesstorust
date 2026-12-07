import { print } from "jayess:console";

function accumulate(depth) {
  if (depth === 0) { return null; }
  const prior = accumulate(depth - 1);
  return { score: (prior?.score ?? 40) + 1, label: prior?.label ?? "ready" };
}

function status(depth) {
  if (depth === 0) { return "base"; }
  if (depth === 1) {
    const prior = status(depth - 1);
    return prior;
  }
  return 42;
}

function main() {
  const result = accumulate(2);
  if (result === null || result.score !== 42 || result.label !== "ready") { return 1; }
  if (accumulate(0) !== null || status(1) !== "base" || status(2) !== 42) { return 2; }
  print(result.score);
  return 42;
}
