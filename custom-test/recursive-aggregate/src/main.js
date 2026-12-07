import { print } from "jayess:console";

function climb(depth) {
  if (depth > 0) {
    const previous = climb(depth - 1);
    return { score: previous.score + 1, label: previous.label };
  }
  const base = { score: 40, label: "ready" };
  return base;
}

function left(depth) {
  return depth > 0 ? right(depth - 1) : [40, "paired"];
}

function right(depth) {
  const pair = left(depth);
  return [pair[0] + 1, pair[1]];
}

function relay(depth) {
  const value = step(depth);
  return value;
}

function step(depth) {
  if (depth > 0) {
    const previous = relay(depth - 1);
    return { score: previous.score + 1 };
  }
  return { score: 40 };
}

function main() {
  const record = climb(2);
  const pair = left(2);
  const relayed = relay(2);
  if (record.score !== 42 || record.label !== "ready" || pair[0] !== 42 || pair[1] !== "paired" || relayed.score !== 42) { return 1; }
  print(42);
  return 42;
}
