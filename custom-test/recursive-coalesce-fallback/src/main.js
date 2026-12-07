import { print } from "jayess:console";

function increment(value) { return value + 1; }
function readScore(record) { return record.score; }

function build(depth) {
  const step = depth > 0 ? increment : null;
  return { score: step?.(readScore(build(depth - 1))) ?? 39 };
}

function main() {
  const record = build(3);
  print(record.score);
  return record.score;
}
