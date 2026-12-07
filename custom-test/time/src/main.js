import { start } from "./clock.js";
import { elapsed, formatDuration, minutes, seconds } from "jayess:time";
import { sleep } from "jayess:timers";
import { waitSync } from "jayess:async";
import { print } from "jayess:console";

async function verify() {
  const timestamp = start();
  await sleep(15);
  if (elapsed(timestamp) < 14.5) { return 1; }
  if (minutes(1.5) !== 90000 || seconds(0.125) !== 125) { return 2; }
  if (formatDuration(-61002.4) !== "-1m1s2ms" || formatDuration(-0.1) !== "0ms") { return 3; }
  try { await sleep(-1); return 4; } catch (message) {}
  try { seconds(1 / 0); return 5; } catch (message) {}
  print(42);
  return 42;
}

function main() {
  return waitSync(verify());
}
