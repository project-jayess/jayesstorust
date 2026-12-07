import { print } from "jayess:console";

function decorate(next, depth, base) {
  if (depth === 0) { return { score: base, label: "ready" }; }
  const previous = next();
  return { score: previous.score + 1, label: previous.label ?? "ready" };
}

function build(depth, base) {
  return decorate(() => build(depth - 1, base), depth, base);
}

function main() {
  const result = build(3, 39);
  if (result.label !== "ready") { return 1; }
  print(result.score);
  return result.score;
}
