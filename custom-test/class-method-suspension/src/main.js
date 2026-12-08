import { Score } from "./score.js";
import { waitSync } from "jayess:async";
import { print } from "jayess:console";
import { completion, next } from "jayess:iterator";

function main() {
  var score = new Score();
  const original = score;
  const steps = score.steps();
  const bonus = score.bonus();
  score = new Score(0);

  const adjustments = Score.adjustments();
  const adjustment = next(adjustments);
  const first = next(steps);
  if (adjustment.value !== 1 || first.value !== 19 || original.total !== 19) { return 1; }
  const second = next(steps);
  if (second.value !== 24) { return 2; }
  next(steps);
  const finished = completion(steps, 0);
  if (finished.value !== 24 || original.total !== 25) { return 3; }

  const result = waitSync(bonus);
  if (result !== 42 || original.async() !== 42 || score.total !== 0) { return 4; }
  print(result);
  return result;
}
