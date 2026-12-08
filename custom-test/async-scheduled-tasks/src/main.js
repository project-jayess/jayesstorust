import {
  cancel, createCancellationToken, delay, race, rejected, resolved,
  sleep, spawn, timeout, waitSync, withCancellation,
} from "jayess:async";
import { create, receiveWithin, send } from "jayess:channel";
import { print } from "jayess:console";
import { setTimeout } from "jayess:timers";

function failure(task) {
  try { waitSync(task); return "unexpected success"; }
  catch (reason) { return reason; }
}

function checkReady() {
  const value = { score: 0 };
  const ready = resolved(value);
  const other = delay({ score: 1 }, 60000);
  const result = waitSync(race([other, ready]));
  result.score = 42;
  if (value.score !== 42 || failure(other) !== "async.waitSync: task already consumed") { return false; }
  return failure(race([delay(0, 60000), rejected("ready rejection")])) === "ready rejection";
}

async function gated(gate) {
  if (receiveWithin(gate, 5000) !== true) { throw "gate elapsed"; }
  return 1;
}

function checkRace() {
  if (waitSync(race([delay(1, 60000), sleep(5)])) !== null) { return false; }
  const gate = create(false);
  const worker = spawn(gated, [gate]);
  const winner = waitSync(race([worker, delay(42, 5)]));
  send(gate, true);
  return winner === 42 && failure(worker) === "async.waitSync: task already consumed";
}

function checkControls() {
  if (waitSync(timeout(resolved(42), 0)) !== 42) { return false; }
  if (waitSync(timeout(delay(42, 5), 5000)) !== 42) { return false; }
  if (failure(timeout(delay(1, 60000), 5)) !== "Jayess async operation timed out") { return false; }
  const token = createCancellationToken();
  setTimeout(active => cancel(active, "cancelled delay"), 0, [token]);
  return failure(withCancellation(delay(1, 60000), token)) === "cancelled delay";
}

function main() {
  if (!checkReady()) { return 1; }
  if (!checkRace()) { return 2; }
  if (!checkControls()) { return 3; }
  print(42);
  return 42;
}
