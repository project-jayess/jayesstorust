import { cancel, createCancellationToken, isCancelled, sleepWithCancellation, waitSync, whenCancelled } from "jayess:async";
import { print } from "jayess:console";
import { clearTimeout, setTimeout } from "jayess:timers";
import { join, sleep, spawn } from "jayess:thread";

function cancelFromWorker(token) {
  sleep(25);
  cancel(token, "worker");
  return 1;
}

function fromQueue() {
  const token = createCancellationToken();
  const unseen = createCancellationToken();
  const task = whenCancelled(token);
  setTimeout(active => { cancel(active, "callback"); }, 0, [token]);
  const later = setTimeout(active => { cancel(active, "later"); }, 0, [unseen]);
  if (waitSync(task) !== "callback" || isCancelled(unseen)) { return false; }
  clearTimeout(later);

  const elapsed = sleepWithCancellation(0, unseen);
  sleep(1);
  cancel(unseen, "after deadline");
  return waitSync(elapsed) === null;
}

function main() {
  const token = createCancellationToken();
  const worker = spawn(cancelFromWorker, [token]);
  try { waitSync(sleepWithCancellation(60000, token)); return 1; } catch (reason) {
    if (reason !== "worker") { return 2; }
  }
  if (join(worker) !== 1 || !fromQueue()) { return 3; }

  cancel(token, "ignored");
  if (waitSync(whenCancelled(token)) !== "worker") { return 4; }
  try { sleepWithCancellation(-1, token); return 5; } catch (reason) {
    if (reason !== "async.sleepWithCancellation: expected a finite nonnegative duration") { return 6; }
  }
  print(42);
  return 42;
}
