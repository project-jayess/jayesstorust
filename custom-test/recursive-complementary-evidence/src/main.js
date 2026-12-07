import { print } from "jayess:console";

function build(depth, takeScore, base) {
  const read = () => depth === 0
    ? { metrics: [base], details: { label: "base" } }
    : build(depth - 1, !takeScore, base);
  const { metrics: [previousScore], details: { label: previousLabel } } = read();
  const result = takeScore
    ? { metrics: [base + 1], details: { label: previousLabel } }
    : { metrics: [previousScore], details: { label: "ready" } };
  return result;
}

function main() {
  const { metrics: [score], details: { label } } = build(2, true, 41);
  if (label !== "ready") { return 1; }
  print(score);
  return score;
}
