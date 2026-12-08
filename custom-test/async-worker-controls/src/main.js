import {
  cancel, createCancellationToken, spawn, timeout,
  timeoutWithCancellation, waitSync, withCancellation, withTimeout,
} from "jayess:async";
import { create, receiveWithin, send } from "jayess:channel";
import { clearTimeout, setTimeout, sleep } from "jayess:timers";
import { print } from "jayess:console";

function release(gate) { send(gate, true); }
async function ordinary() { return 42; }

async function score(gate, reject) {
  if (receiveWithin(gate, 8000) !== true) { throw "worker gate elapsed"; }
  if (reject) { throw "worker rejected"; }
  return 42;
}

async function stop(gate, token) {
  if (receiveWithin(gate, 8000) !== true) { throw "stop gate elapsed"; }
  cancel(token, "stopped by a worker");
}

function failure(task) {
  try { waitSync(task); return "unexpected success"; }
  catch (reason) { return reason; }
}

async function workerWins() {
  const gate = create(false);
  const done = withTimeout(spawn(score, [gate, false]), 5000);
  setTimeout(release, 5, [gate]);
  if (await done !== 42) { return false; }

  const rejected = create(false);
  const result = timeout(spawn(score, [rejected, true]), 5000);
  send(rejected, true);
  return failure(result) === "worker rejected";
}

function deadlineWins() {
  const gate = create(false);
  const task = spawn(score, [gate, false]);
  const future = setTimeout(release, 60000, [gate]);
  const reason = failure(timeout(task, 5));
  clearTimeout(future);
  send(gate, true);
  return reason === "Jayess async operation timed out" && waitSync(future.done) === null &&
    failure(task) === "async.waitSync: task already consumed";
}

function combinedOrdering(cancelFirst) {
  const gate = create(false);
  const token = createCancellationToken();
  const task = spawn(score, [gate, false]);
  if (cancelFirst) { cancel(token, "before deadline"); }
  const controlled = timeoutWithCancellation(task, 0, token);
  waitSync(sleep(5));
  cancel(token, "after deadline");
  const reason = failure(controlled);
  send(gate, true);
  return reason === (cancelFirst ? "before deadline" : "Jayess async operation timed out");
}

function cancellationWins() {
  const taskGate = create(false);
  const stopGate = create(false);
  const token = createCancellationToken();
  const task = spawn(score, [taskGate, false]);
  const stopper = spawn(stop, [stopGate, token]);
  setTimeout(release, 5, [stopGate]);
  const reason = failure(withCancellation(task, token));
  send(taskGate, true);
  waitSync(stopper);
  return reason === "stopped by a worker";
}

function main() {
  if (!waitSync(workerWins())) { return 1; }
  if (!deadlineWins()) { return 2; }
  if (!cancellationWins()) { return 3; }
  if (!combinedOrdering(true) || !combinedOrdering(false)) { return 4; }
  const deferred = ordinary();
  if (failure(timeout(deferred, 5)) !== "async.timeout: expected a ready, timed, or native worker task") { return 5; }
  if (waitSync(deferred) !== 42) { return 6; }
  print(42);
  return 42;
}
