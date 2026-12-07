import { print } from "jayess:console";

function decorate({ seed, continuation }, depth) {
  if (depth === 0) { return seed; }
  const [next] = continuation;
  const previous = next();
  return { score: previous.score + 1, label: previous.label };
}

function build(depth, base) {
  const seed = { score: base, label: "ready" };
  const continuation = [() => build(depth - 1, base)];
  return decorate({ ...{ seed }, continuation }, depth);
}

function main() {
  const value = build(3, 39);
  if (value.label !== "ready") { return 1; }
  print(value.score);
  return value.score;
}
