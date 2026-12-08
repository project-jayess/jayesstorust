import { isSequence, slice } from "jayess:array";
import { any, delay, rejected, waitSync } from "jayess:async";
import { print } from "jayess:console";

async function checkSuccess() {
  const loser = delay(1, 60000);
  try {
    if (await any([rejected(0), loser, delay(42, 5)]) !== 42) { return false; }
  } catch { return false; }
  try { waitSync(loser); return false; }
  catch (reason) { return reason === "async.waitSync: task already consumed"; }
}

function checkReasons() {
  const payload = [19, 23];
  const early = rejected(payload);
  const late = rejected("message");
  const shape = slice([payload, "message"], 0);
  try { waitSync(any([late, early])); return false; }
  catch (reason) {
    if (!isSequence(reason, shape)) { return false; }
    const expected = ["message", payload];
    var index = 0;
    for (const item of reason) {
      if (item !== expected[index]) { return false; }
      index = index + 1;
    }
    return index === 2;
  }
}

function checkEmpty() {
  const shape = slice([""], 0);
  try { waitSync(any([])); return false; }
  catch (reason) {
    if (!isSequence(reason, shape)) { return false; }
    for (const _ of reason) { return false; }
    return true;
  }
}

function checkDuplicates() {
  const task = delay(42, 0);
  try { waitSync(any([task, task])); return false; }
  catch (reason) {
    return reason === "async.any requires distinct tasks" && waitSync(task) === 42;
  }
}

function main() {
  if (!waitSync(checkSuccess())) { return 1; }
  if (!checkReasons() || !checkEmpty() || !checkDuplicates()) { return 2; }
  print(42);
  return 42;
}
