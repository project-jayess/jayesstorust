import { Score } from "./score.js";
import { print } from "jayess:console";
import { completion, next } from "jayess:iterator";
import { join, spawn } from "jayess:thread";

function addOnWorker(score) {
  score.add(5);
  return score;
}

function onlyPublicFields(score) {
  const copied = { ...score };
  const { ...visible } = score;
  var count = 0;
  for (const key in score) {
    if (key !== "total") { return false; }
    count = count + 1;
  }
  return count === 1 && copied.total === 19 && visible.total === 19 &&
    score["#value"] === null && copied["#value"] === null && visible["#value"] === null;
}

function main() {
  const first = new Score();
  const second = new Score();
  if (!onlyPublicFields(first) || first.read(second) !== 20) { return 1; }

  const worker = spawn(addOnWorker, [first]);
  const copy = join(worker);
  if (first.read(first) !== 19 || copy.read(copy) !== 24) { return 2; }

  const updates = first.update(first, second);
  const step = next(updates);
  if (step.value !== "points" || first.read(first) !== 19) { return 3; }
  next(updates);
  const result = completion(updates, 0);
  if (result.value !== 42 || first.read(first) !== 42 || second.read(second) !== 20) { return 4; }

  print(first.read(first));
  return first.read(first);
}
