import {
  allSettledConcurrent, cancel, createCancellationToken, delay, race, sleep, timeout, waitSync, withCancellation,
} from "jayess:async";
import { print } from "jayess:console";

async function score(state, milliseconds) {
  state.started = true;
  await sleep(milliseconds);
  state.finished = true;
  return 42;
}

async function release(token, state) {
  if (!state.started) { return false; }
  cancel(token, "peer cancelled");
  return true;
}

async function checkDeadline() {
  const state = { started: false, finished: false };
  try { await timeout(score(state, 0), 0); return false; } catch (reason) {
    if (reason !== "Jayess async operation timed out" || state.started) { return false; }
  }
  const pending = score(state, 60000);
  try { await timeout(pending, 10); return false; } catch (reason) {
    if (reason !== "Jayess async operation timed out" || state.finished) { return false; }
  }
  try { await pending; return false; } catch (reason) {
    if (reason !== "await: task already consumed") { return false; }
  }
  return await race([timeout(score(state, 0), 60000), delay(0, 60000)]) === 42;
}

async function checkCancellation() {
  const state = { started: false, finished: false };
  const token = createCancellationToken();
  const controlled = withCancellation(score(state, 60000), token);
  const [waiting, peer] = await allSettledConcurrent([controlled, release(token, state)]);
  return waiting.reason === "peer cancelled" && peer.value === true && !state.finished;
}

async function reject(payload) {
  await sleep(0);
  throw payload;
}

async function checkRejection() {
  const payload = { score: 42 };
  try { await timeout(reject(payload), 60000); return false; } catch (reason) {
    return reason === payload;
  }
}

function main() {
  if (!waitSync(checkDeadline())) { return 1; }
  if (!waitSync(checkCancellation())) { return 2; }
  if (!waitSync(checkRejection())) { return 3; }
  print(42);
  return 42;
}
