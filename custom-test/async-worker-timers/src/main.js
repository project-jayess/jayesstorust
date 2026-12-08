import { spawn, waitSync } from "jayess:async";
import { create, receiveWithin, send } from "jayess:channel";
import { clearTimeout, runNext, setTimeout } from "jayess:timers";
import { print } from "jayess:console";

async function afterRelease(gate, reject) {
  if (receiveWithin(gate, 3000) !== true) { throw "timer did not release the worker"; }
  if (reject) { throw "worker rejected"; }
  return 42;
}

async function catchWorker(gate) {
  try {
    await spawn(afterRelease, [gate, true]);
    return "unexpected success";
  } catch (message) {
    return message;
  }
}

function release(gate) {
  send(gate, true);
}

function main() {
  const gate = create(false);
  const task = spawn(afterRelease, [gate, false]);
  setTimeout(release, 15, [gate]);
  const later = setTimeout(() => 1, 60000);
  const score = waitSync(task);
  clearTimeout(later);
  if (score !== 42 || waitSync(later.done) !== null) { return 1; }

  const secondGate = create(false);
  const callback = setTimeout(catchWorker, 0, [secondGate]);
  setTimeout(release, 15, [secondGate]);
  if (waitSync(callback.done) !== "worker rejected" || runNext()) { return 2; }
  print(score);
  return score;
}
