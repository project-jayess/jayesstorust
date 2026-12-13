import { waitSync } from "jayess:async";

async function change(score, value) {
  score.points = value;
  return score.points;
}

function prepare(score, value) {
  return change(score, value);
}

async function consume(task, enabled) {
  if (!enabled) { return 42; }
  return await task;
}

export function checkTasks(score) {
  const wait = waitSync;
  const deferred = prepare(score, "guarded");
  if (wait(consume(deferred, false)) !== 42) { return false; }
  return wait(consume(prepare(score, 42), true)) === 42;
}
