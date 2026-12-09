import { allSettledConcurrent, cancel, createCancellationToken, delay, race, sleep, whenCancelled } from "jayess:async";

async function score(state, value, pending) {
  state.started = state.started + 1;
  if (pending) { await sleep(60000); }
  state.finished = state.finished + 1;
  return value;
}

export async function checkRace() {
  const state = { started: 0, finished: 0 };
  const loser = score(state, 0, true);
  const selection = race([loser, score(state, 42, false)]);
  if (state.started !== 0) { return false; }
  if (await selection !== 42 || state.started !== 2 || state.finished !== 1) { return false; }
  try { await loser; return false; } catch (reason) {
    return reason === "await: task already consumed";
  }
}

async function waitForRelease(token) {
  return await whenCancelled(token) === "released" ? 42 : 0;
}

async function release(token) {
  cancel(token, "released");
  return true;
}

export async function checkNested() {
  const token = createCancellationToken();
  const selection = race([waitForRelease(token), delay(0, 60000)]);
  const [selected, notified] = await allSettledConcurrent([selection, release(token)]);
  return selected.value === 42 && notified.value === true;
}
