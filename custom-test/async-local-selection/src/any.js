import { isSequence, slice } from "jayess:array";
import { any, rejected, sleep } from "jayess:async";

async function reject(reason) {
  await sleep(0);
  throw reason;
}

async function accept() {
  await sleep(0);
  return 42;
}

export async function checkAny() {
  if (await any([reject("local"), accept()]) !== 42) { return false; }
  const expected = ["local", "ready"];
  const shape = slice(expected, 0);
  try { await any([reject("local"), rejected("ready")]); return false; }
  catch (reasons) {
    if (!isSequence(reasons, shape)) { return false; }
    var index = 0;
    for (const reason of reasons) {
      if (reason !== expected[index]) { return false; }
      index++;
    }
    return index === 2;
  }
}
