import { print } from "jayess:console";

function base(depth) {
  if (depth === 0) { return 42; }
  return null;
}

function readScore(record) { return record.score; }

function build(depth) {
  return { score: base(depth) ?? readScore(build(depth - 1)) };
}

function main() {
  const result = build(3);
  print(result.score);
  return result.score;
}
