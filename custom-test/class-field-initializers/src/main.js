import { Score } from "./score.js";
import { print } from "jayess:console";

function main() {
  const first = new Score(4);
  const second = new Score();
  const stats = first.stats;
  const alias = first.shared;
  const other = second.stats;
  if (stats !== alias || stats === other || stats.value !== 18 || other.value !== 19) { return 1; }
  if (first.label !== 4 || second.label !== 0 || first.initial !== 21) { return 2; }

  stats.value = 21;
  const result = alias.value + first.initial;
  if (result !== 42 || other.value !== 19) { return 3; }
  print(result);
  return result;
}
