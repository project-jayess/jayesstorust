import { race, resolved, spawn, waitSync } from "jayess:async";
import { create, receiveWithin, send } from "jayess:channel";
import { print } from "jayess:console";
import { map, range } from "jayess:iter";
import { setTimeout } from "jayess:timers";

function release(gate) { send(gate, true); }

async function slow(gate, finished) {
  if (receiveWithin(gate, 5000) !== true) { throw "slow worker deadline"; }
  send(finished, true);
  return "slow";
}

async function fast(gate) {
  if (receiveWithin(gate, 5000) !== true) { throw "fast worker deadline"; }
  return 42;
}

async function reject() { throw "worker rejected"; }
async function ordinary() { return 1; }

function checkWinner() {
  const slowGate = create(false);
  const fastGate = create(false);
  const finished = create(false);
  const loser = spawn(slow, [slowGate, finished]);
  const inputs = [loser, spawn(fast, [fastGate])];
  const pending = race(inputs);
  inputs[1] = resolved(0);
  setTimeout(release, 1, [fastGate]);
  const winner = waitSync(pending);
  send(slowGate, true);
  if (winner !== 42 || receiveWithin(finished, 5000) !== true) { return false; }
  try { waitSync(loser); return false; } catch (reason) {
    return reason === "async.waitSync: task already consumed";
  }
}

function checkValidation() {
  const gate = create(false);
  const task = spawn(fast, [gate]);
  send(gate, true);
  try { waitSync(race([task, task])); return false; } catch (reason) {
    if (reason !== "async.race requires distinct tasks") { return false; }
  }
  const completed = ordinary();
  if (waitSync(completed) !== 1) { return false; }
  try { waitSync(race([task, completed])); return false; } catch (reason) {
    if (reason !== "async.race: task already consumed") { return false; }
  }
  return waitSync(task) === 42;
}

async function checkRejection(count, expected) {
  const inputs = map(range(0, count, 1), index => spawn(reject, []));
  try { await race(inputs); return false; } catch (reason) { return reason === expected; }
}

function main() {
  if (!checkWinner()) { return 1; }
  if (!checkValidation()) { return 2; }
  if (!waitSync(checkRejection(1, "worker rejected"))) { return 3; }
  if (!waitSync(checkRejection(0, "async.race requires at least one task"))) { return 4; }
  print(42);
  return 42;
}
