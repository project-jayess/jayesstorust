import { print } from "jayess:console";

function readTail(previous) {
  if (previous === null) { return "seed"; }
  return previous.tail;
}

function readEnabledTail(previous, enabled) {
  return enabled && !(previous === null) ? previous.tail : false;
}

function build(depth, enabled) {
  if (depth === 0) { return null; }
  const previous = build(depth - 1, enabled);
  return {
    head: readTail(previous),
    selected: readEnabledTail(previous, enabled),
    tail: 42,
  };
}

function main() {
  const first = build(1, true);
  if (first === null || first.head !== "seed" || first.selected !== false) { return 1; }
  const second = build(2, true);
  if (second === null || second.head !== 42 || second.selected !== 42) { return 2; }
  const disabled = build(2, false);
  const score = disabled === null ? 0 : disabled.tail;
  if (disabled === null || disabled.selected !== false || score !== 42) { return 3; }
  print(score);
  return score;
}
