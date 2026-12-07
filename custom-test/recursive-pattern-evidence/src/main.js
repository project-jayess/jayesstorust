import { print } from "jayess:console";

function decorate({ prefix, steps: [{ score }, { label = prefix }] }) {
  return { score: score + 1, label };
}

function build(depth, base, prefix) {
  const next = () => depth === 0 ? { score: base, label: prefix } : build(depth - 1, base, prefix);
  return decorate({ prefix, steps: [next(), {}] });
}

function main() {
  const result = build(2, 39, "ready");
  if (result.label !== "ready") { return 1; }
  print(result.score);
  return result.score;
}
