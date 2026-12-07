import * as timers from "jayess:timers";
import { waitSync } from "jayess:async";
import { print } from "jayess:console";

function main() {
  var calls = 0;
  const first = timers.setTimeout(() => { calls++; return 19; }, 0);
  const second = timers.setTimeout(() => {
    if (calls !== 1) { return 99; }
    calls++;
    return 23;
  }, 0);
  const skipped = timers.setTimeout(() => { calls = 100; return 99; }, 0);
  timers.clearTimeout(skipped);
  if (calls !== 0 || waitSync(skipped.done) !== null) { return 1; }
  const sum = (waitSync(second.done) ?? 0) + (waitSync(first.done) ?? 0);
  if (calls !== 2 || sum !== 42) { return 2; }

  const interval = timers.setInterval(() => { calls++; return calls; }, 1);
  if (!timers.runNext() || !timers.runNext()) { return 3; }
  timers.clearInterval(interval);
  if (waitSync(interval.done) !== 4 || calls !== 4 || timers.runNext()) { return 4; }

  const failure = timers.setTimeout(() => { throw "timer failed"; }, 0);
  try {
    waitSync(failure.done);
    return 5;
  } catch (message) {
    if (message !== "timer failed") { return 6; }
  }
  if (timers.runNext()) { return 7; }
  print(sum);
  return 42;
}
