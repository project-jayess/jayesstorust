import { spawn, waitSync } from "jayess:async";
import { isArray } from "jayess:array";
import { print } from "jayess:console";

async function work(scores, fail, numeric) {
  if (fail) {
    if (numeric) { throw scores[0]; }
    throw scores;
  }
  return scores[0] + scores[1];
}

async function forward(scores, fail, numeric) {
  try { return await (fail ? work(scores, true, numeric) : override()); }
  finally {}
}

async function override() {
  try { throw () => 42; }
  finally { return 42; }
}

function checkLocalIdentity(scores) {
  try { waitSync(forward(scores, true, false)); return false; }
  catch (reason) { return reason === scores; }
}

function checkWorkerCopy(scores) {
  try { waitSync(spawn(forward, [scores, true, false])); return false; }
  catch (reason) {
    if (!isArray(reason) || reason === scores) { return false; }
    reason[0] = reason[0] + reason[1];
    return reason[0] === 42 && scores[0] === 19;
  }
}

async function checkWorkerNumber(scores) {
  try { await spawn(forward, [scores, true, true]); return 0; }
  catch (reason) { if (reason === 19) { return 19; } return 0; }
}

function main() {
  const scores = [19, 23];
  if (!checkLocalIdentity(scores)) { return 1; }
  if (!checkWorkerCopy(scores)) { return 2; }
  if (waitSync(checkWorkerNumber(scores)) !== 19) { return 3; }
  if (waitSync(spawn(override, [])) !== 42) { return 4; }
  try {
    const answer = waitSync(spawn(forward, [scores, false, false]));
    print(answer);
    return answer;
  } catch (reason) {
    return 5;
  }
}
