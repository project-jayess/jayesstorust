import { allSettledConcurrent, finallyDo, resolved, waitSync } from "jayess:async";
import { snapshot } from "jayess:array";
import { print } from "jayess:console";

class Score { points = 0; }

async function update(score, points) {
  score.points = points;
  return score.points;
}

function batch(score, points) {
  const tasks = snapshot([update(score, points), resolved(1)]);
  const settle = allSettledConcurrent;
  return settle(tasks);
}

function main() {
  const score = new Score();
  const unused = batch(score, "deferred");
  const clean = async () => { await update(score, 42); };
  const report = waitSync(finallyDo(batch(score, 19), clean));
  if (report[0].status !== "fulfilled" || report[0].value !== 19 || score.points !== 42) { return 1; }
  print(score.points);
  return score.points;
}
