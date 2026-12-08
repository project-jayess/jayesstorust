import { all, delay, rejected, resolved, spawn, timeout, waitSync } from "jayess:async";
import { print } from "jayess:console";
import { completion, next } from "jayess:iterator";

function* keep(value) {
  try { return value; }
  finally { yield "cleanup"; }
}

function* forward(value) {
  return yield* keep(value);
}

function retrieve(value) {
  const handle = forward(value);
  const cleanup = next(handle);
  if (cleanup.value !== "cleanup") { return null; }
  const pending = completion(handle, value);
  const end = next(handle);
  if (pending.done || pending.value !== null || !end.done) { return null; }
  const result = completion(handle, value);
  return result.value;
}

async function worker(value) { return value; }

function checkTasks() {
  const original = { task: all([timeout(delay(19, 0), 5000), spawn(worker, [23])]) };
  const returned = retrieve(original);
  if (returned === null || returned !== original || returned.task !== original.task) { return false; }
  const [first, second] = waitSync(returned.task);
  if (first + second !== 42) { return false; }
  try { waitSync(original.task); return false; }
  catch (reason) { return reason === "async.waitSync: task already consumed"; }
}

function choose(success) {
  return success ? resolved(null) : rejected(42);
}

function checkRejection() {
  const task = choose(false);
  const returned = retrieve(task);
  if (returned === null || returned !== task) { return false; }
  try { waitSync(returned); return false; }
  catch (reason) { return reason === 42; }
}

function main() {
  if (!checkTasks() || !checkRejection()) { return 1; }
  const ready = resolved(42);
  const selected = ready || worker(0);
  if (selected !== ready) { return 2; }
  const score = waitSync(selected);
  print(score);
  return score;
}
