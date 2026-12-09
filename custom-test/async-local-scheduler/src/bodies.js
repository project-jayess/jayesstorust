import { rejected, sleep, spawn } from "jayess:async";
import { receiveWithin, send } from "jayess:channel";
import { setTimeout } from "jayess:timers";

function waitForSignal(gate) {
  if (receiveWithin(gate, 3000) !== true) { throw "scheduler did not release the worker"; }
  return 19;
}

async function worker(gate) {
  return waitForSignal(gate);
}

export async function score(state, gate) {
  const initial = state.score;
  state.started = true;
  try {
    const points = await spawn(worker, [gate]);
    return initial + points;
  } finally {
    await sleep(1);
    state.cleaned = state.cleaned + 1;
  }
}

function release(gate) {
  send(gate, true);
}

export async function signal(state, gate) {
  if (!state.started || state.cleaned !== 0) { throw "tasks ran out of order"; }
  state.score = 99;
  setTimeout(release, 0, [gate]);
  return "released";
}

export async function rejectAfterWait() {
  try {
    await rejected(23);
  } catch (reason) {
    await sleep(1);
    throw reason;
  }
  return 0;
}
