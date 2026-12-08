import { isArray } from "jayess:array";
import { print } from "jayess:console";
import { join, joinResult, spawn } from "jayess:thread";
import { joinAll, runAll } from "jayess:workqueue";

function fail(value) { throw value; }
function work(scores, stop) {
  if (stop) { fail(scores); }
  return scores[0] + scores[1];
}

function checkCopy(scores) {
  try { join(spawn(work, [scores, true])); return false; }
  catch (reason) {
    if (!isArray(reason) || reason === scores) { return false; }
    reason[0] = reason[0] + reason[1];
    return reason[0] === 42 && scores[0] === 19;
  }
}

function checkBatch() {
  const jobs = runAll([{ callback: fail, args: [42] }, { callback: fail, args: [false] }]);
  try { joinAll(jobs); return false; }
  catch (reason) { return reason === 42; }
}

function main() {
  const scores = [19, 23];
  if (!checkCopy(scores) || !checkBatch()) { return 1; }
  const failed = joinResult(spawn(fail, [null]));
  if (failed.ok || failed.error !== null) { return 2; }
  const number = joinResult(spawn(fail, [42]));
  if (number.ok || number.error !== 42) { return 3; }
  const success = joinResult(spawn(work, [scores, false]));
  if (!success.ok || success.error !== null || success.value !== 42) { return 4; }
  print(42);
  return 42;
}
