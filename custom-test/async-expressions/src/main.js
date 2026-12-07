import { waitSync } from "jayess:async";
import { print } from "jayess:console";
import { toUpper } from "jayess:string";
import { setTimeout, sleep } from "jayess:timers";

function defaultAmount(state) {
  state.defaults = state.defaults + 1;
  return 19;
}

function makeReader(state) {
  return async function (amount = defaultAmount(state)) {
    state.runs = state.runs + 1;
    return { score: amount + state.offset };
  };
}

function main() {
  const state = { defaults: 0, runs: 0, offset: 0 };
  const read = makeReader(state);
  const pending = read(null);
  if (state.defaults !== 1 || state.runs !== 0) { return 1; }
  state.offset = 23;
  const first = waitSync(pending);
  if (first.score !== 42 || state.runs !== 1) { return 2; }

  const title = async label => toUpper(label);
  const completeTitle = async () => {
    var result = null;
    result = await title("ready");
    return result;
  };
  if (waitSync(completeTitle()) !== "READY") { return 3; }
  const async = async => async + 1;
  if (async(41) !== 42) { return 4; }

  const timer = setTimeout(async (amount) => {
    await sleep(0);
    const result = await read(amount);
    return result.score;
  }, 0, [19]);
  if (waitSync(timer.done) !== 42 || state.runs !== 2 || state.defaults !== 1) { return 5; }

  const failLater = async () => { throw "closure failure"; };
  const failed = failLater();
  try { waitSync(failed); return 6; } catch (message) {
    if (message !== "closure failure") { return 7; }
  }
  print(42);
  return 42;
}
