import { print } from "jayess:console";
import { trim } from "jayess:string";

function makeScore(label) {
  return { label: trim(label), score: 42 };
}

function select(depth) {
  if (depth > 0) {
    const prior = select(depth - 1);
    return { build: prior.build };
  }
  return { build: makeScore };
}

function main() {
  const selected = select(3);
  const result = selected.build(" answer ");
  if (result.label !== "answer" || result.score !== 42) { return 1; }
  print(result.score);
  return result.score;
}
