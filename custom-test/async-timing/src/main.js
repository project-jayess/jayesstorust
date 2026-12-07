import { delay, sleep, waitSync } from "jayess:async";
import { print } from "jayess:console";
import { clearTimeout, runNext, setTimeout } from "jayess:timers";

function takeValue(state) {
  state.taken = true;
  return state.score;
}

function takeDuration(state) {
  if (!state.taken) { throw "delay evaluated its duration first"; }
  return 1;
}

function main() {
  const state = { score: 42, taken: false, order: 0 };
  const due = setTimeout(() => { state.order = 1; }, 0);
  const result = delay(takeValue(state), takeDuration(state));
  const later = setTimeout(() => { state.order = 2; }, 1000);
  if (!state.taken || state.order !== 0) { return 1; }
  state.score = 0;
  if (waitSync(result) !== 42 || state.order !== 1) { return 2; }
  waitSync(due.done);
  clearTimeout(later);

  const resumed = setTimeout(() => { state.order = 3; }, 0);
  if (waitSync(sleep(0)) !== null || state.order !== 3 || runNext()) { return 3; }
  waitSync(resumed.done);

  try { delay(42, -1); return 4; } catch (message) {
    if (message !== "async.delay: expected a finite nonnegative duration") { return 5; }
  }
  try { sleep(1 / 0); return 6; } catch (message) {
    if (message !== "async.sleep: expected a finite nonnegative duration") { return 7; }
  }
  print(42);
  return 42;
}
