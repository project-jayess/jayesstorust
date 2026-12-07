import { label, total } from "rust:standard-probe";
import { print } from "jayess:console";

function main() {
  if (label("終") !== "終" || label(null) !== null) { return 1; }
  const score = total({ first: 19, second: 23 });
  print(score);
  return score;
}
