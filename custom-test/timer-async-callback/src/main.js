import * as timers from "jayess:timers";
import { waitSync } from "jayess:async";
import { print } from "jayess:console";

async function first(state, amount) {
  state.order = 1;
  await timers.sleep(1);
  if (state.order !== 2) { return 0; }
  state.order = 3;
  return amount;
}

async function fails() {
  await timers.sleep(0);
  throw "async timer failure";
}

function main() {
  const state = { order: 0 };
  const timer = timers.setTimeout(first, 0, [state, 19]);
  const second = timers.setTimeout(() => {
    if (state.order !== 1) { return 0; }
    state.order = 2;
    return 23;
  }, 0);
  const total = (waitSync(timer.done) ?? 0) + (waitSync(second.done) ?? 0);
  if (total !== 42 || state.order !== 3) { return 1; }
  const failure = timers.setTimeout(fails, 0);
  try {
    waitSync(failure.done);
    return 2;
  } catch (message) {
    if (message !== "async timer failure") { return 3; }
  }
  if (timers.runNext()) { return 4; }
  print(total);
  return 42;
}
