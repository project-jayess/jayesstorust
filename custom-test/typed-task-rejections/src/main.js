import {
  all, allSettled, catchError, delay, finallyDo, race, rejected, resolved, retry, timeout, waitSync,
} from "jayess:async";
import { isArray } from "jayess:array";
import { print } from "jayess:console";

function failed(payload) { return rejected(payload); }

function checkRecovery() {
  const payload = [19, 23];
  const recovery = catchError(failed(payload), reason => {
    if (!isArray(reason)) { return null; }
    reason[0] = reason[0] + reason[1];
    return reason;
  });
  return waitSync(recovery) === payload && payload[0] === 42;
}

async function checkAwait() {
  const pending = finallyDo(rejected(false), () => rejected(42));
  try { await pending; return false; }
  catch (reason) { return reason === 42; }
}

function checkBatch() {
  const [ok, bad, absent] = waitSync(allSettled([resolved(1), rejected(true), rejected(null)]));
  if (ok.value !== 1 || bad.reason !== true || absent.status !== "rejected" || absent.reason !== null) { return false; }
  try { waitSync(all([resolved(1), rejected([42])])); return false; }
  catch (reason) { return isArray(reason) && reason[0] === 42; }
}

function failureIs42(task) {
  try { waitSync(task); return false; }
  catch (reason) { return reason === 42; }
}

function checkSelection() {
  return failureIs42(race([delay(1, 60000), rejected(42)])) &&
    failureIs42(timeout(rejected(42), 0));
}

function checkRetry() {
  const state = { attempts: 0 };
  const complete = retry(() => {
    state.attempts = state.attempts + 1;
    return rejected(state.attempts);
  }, 2);
  try { waitSync(complete); return false; }
  catch (reason) { return reason === 2 && state.attempts === 2; }
}

function main() {
  if (!checkRecovery()) { return 1; }
  if (!waitSync(checkAwait())) { return 2; }
  if (!checkBatch()) { return 3; }
  if (!checkSelection()) { return 4; }
  if (!checkRetry()) { return 5; }
  print(42);
  return 42;
}
