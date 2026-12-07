import { advance, empty, values } from "rust:copy-cell-probe";
import { print } from "jayess:console";

function main() {
  const [score, ready] = advance([19, false]);
  if (score !== 42 || !ready || values() !== 42 || empty() !== null) { return 1; }
  print(score);
  return score;
}
