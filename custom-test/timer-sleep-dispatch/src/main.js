import * as timers from "jayess:timers";
import { waitSync } from "jayess:async";
import { print } from "jayess:console";

async function pause() {
  await timers.sleep(1);
}

function main() {
  var calls = 0;
  const due = timers.setTimeout(() => { calls = calls + 19; return calls; }, 0);
  const later = timers.setTimeout(() => { calls = 99; }, 60000);
  const task = pause();
  if (calls !== 0) { return 1; }
  waitSync(task);
  if (calls !== 19 || waitSync(due.done) !== 19) { return 2; }
  timers.clearTimeout(later);
  if (timers.runNext()) { return 3; }

  const failure = timers.setTimeout(() => { throw "callback while sleeping"; }, 0);
  try {
    waitSync(timers.sleep(1));
    return 4;
  } catch (message) {
    if (message !== "callback while sleeping") { return 5; }
  }
  if (waitSync(failure.done) !== null || timers.runNext()) { return 6; }
  print(calls + 23);
  return 42;
}
