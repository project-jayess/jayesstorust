import { Counter, observed } from "./counter.js";
import { print } from "jayess:console";

function main() {
  const instance = new Counter();
  if (Counter.initial !== 12 || Counter.doubled !== 24 || observed() !== 3) { return 1; }

  Counter.initial = Counter.initial + 1;
  const score = Counter.add(26) + Counter.initial;
  if (score !== 42 || Counter.score !== 29 || instance.static() !== 0) { return 2; }

  print(score);
  return score;
}
