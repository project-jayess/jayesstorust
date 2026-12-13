import { print } from "jayess:console";
import { conditionalWrite, Score, select } from "./editor.js";
import { waitSync } from "jayess:async";
import { checkTasks } from "./forwarded-task.js";

function choose(write) { return write ? "write" : "inspect"; }
function setPreference(record, key, value) { record[key] = value; }
async function updateLater(score, points) { score.points = points; return score.points; }
async function forwardUpdate(score, points) { return await updateLater(score, points); }

function main() {
  const score = new Score();
  const field = "points";
  const update = select("write");
  update(score, field, 42);
  const handle = select(choose(false));
  const points = handle(score, field, "ignored by inspect");
  conditionalWrite(score, "ignored by guard", false);
  const preferences = { enabled: false };
  const alias = preferences;
  setPreference(alias, "enabled", true);
  const unused = updateLater(score, "unused");
  const scheduled = forwardUpdate(score, 42);
  const finished = waitSync(scheduled);
  if (points !== 42 || score.points !== 42 || finished !== 42 || !preferences.enabled) { return 1; }
  if (!checkTasks(score)) { return 2; }
  print(points);
  return points;
}
