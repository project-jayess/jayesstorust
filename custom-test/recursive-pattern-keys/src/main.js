import { print } from "jayess:console";

function decorate(next) {
  const previous = next();
  const { missing = previous.score, [previous.key]: picked = 0, note, ...rest } =
    { slot: 1, note: 2, extra: 3 };
  return {
    score: missing + picked + (rest.slot ?? 0),
    note,
    key: "slot",
    extra: rest.extra ?? 0,
  };
}

function build(depth, base) {
  const next = () => depth === 0
    ? { score: base, note: 2, key: "slot", extra: 3 }
    : build(depth - 1, base);
  return decorate(next);
}

function main() {
  const result = build(2, 39);
  if (result.note !== 2 || result.extra !== 3) { return 1; }
  print(result.score);
  return result.score;
}
