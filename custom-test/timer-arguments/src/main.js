import * as timers from "jayess:timers";
import { waitSync } from "jayess:async";
import { print } from "jayess:console";

function named(label, amount) {
  if (label === "named") { return amount; }
  return 0;
}

function main() {
  const arguments = ["named", 19];
  const timeout = timers.setTimeout(named, 0, arguments);
  arguments[0] = "changed";
  arguments[1] = 100;

  var ticks = 0;
  const interval = timers.setInterval((enabled, amount) => {
    ticks++;
    if (enabled) { return amount; }
    return null;
  }, 1, [true, 23]);
  const first = waitSync(timeout.done);
  if (first !== 19 || !timers.runNext() || !timers.runNext()) { return 1; }
  timers.clearInterval(interval);
  const last = waitSync(interval.done);
  if (last !== 23 || ticks !== 2 || timers.runNext()) { return 2; }
  print((first ?? 0) + (last ?? 0));
  return 42;
}
