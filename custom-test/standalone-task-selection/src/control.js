import {
  allSettledConcurrent, cancel, cancellationReason, createCancellationToken, delay,
  isCancellationToken, isCancelled, resolved, sleep, sleepWithCancellation,
  timeout, timeoutWithCancellation, waitSync, whenCancelled, withCancellation, withTimeout
} from "jayess:async";

export function checksControl() {
  const token = createCancellationToken();
  if (!isCancellationToken(token) || isCancelled(token) || cancellationReason(token) !== null) { return false; }
  const available = resolved(42);
  waitSync(sleep(1));
  cancel(token);
  if (waitSync(timeoutWithCancellation(available, 0, token)) !== 42) { return false; }
  if (waitSync(whenCancelled(token)) !== "cancelled" || waitSync(withTimeout(resolved(42), 0)) !== 42) { return false; }
  try {
    waitSync(timeout(delay(0, 60000), 0));
    return false;
  } catch (reason) {
    if (reason !== "Jayess async operation timed out") { return false; }
  }

  const peer = createCancellationToken();
  var started = false;
  var finished = false;
  const held = (async () => {
    started = true;
    await sleep(60000);
    finished = true;
    return 0;
  })();
  const stop = (async () => { cancel(peer, "peer"); cancel(peer, "ignored"); })();
  const [work, nap, signal, stopped] = waitSync(allSettledConcurrent([
    withCancellation(held, peer), sleepWithCancellation(60000, peer), whenCancelled(peer), stop
  ]));
  return started && !finished && stopped.status === "fulfilled" && isCancelled(peer) &&
    cancellationReason(peer) === "peer" && work.reason === "peer" && nap.reason === "peer" && signal.value === "peer";
}
