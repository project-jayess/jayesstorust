import { all, allSettled, allSettledConcurrent, isAsync, rejected, resolved, sleep, waitSync } from "jayess:async";

export function checkBatches() {
  const first = resolved(19);
  const inputs = [first, resolved(23)];
  const captured = all(inputs);
  inputs[1] = resolved(99);
  const [left, right] = waitSync(captured);
  if (left + right !== 42 || !isAsync(first)) { return false; }

  const [used, no, yes] = waitSync(allSettled([first, rejected(null), resolved(null)]));
  if (used.status !== "rejected" || no.status !== "rejected" || no.reason !== null ||
      yes.status !== "fulfilled" || yes.value !== null) { return false; }
  const spare = resolved(42);
  try {
    waitSync(all([rejected("stop"), spare]));
    return false;
  } catch (reason) {
    if (reason !== "stop" || waitSync(spare) !== 42) { return false; }
  }

  var firstStarted = false;
  var secondStarted = false;
  const slow = async () => {
    firstStarted = true;
    await sleep(25);
    if (!secondStarted) { throw "missing concurrent task"; }
    return 19;
  };
  const fast = async () => {
    if (!firstStarted) { throw "incorrect start order"; }
    secondStarted = true;
    return 23;
  };
  const [firstResult, secondResult] = waitSync(allSettledConcurrent([slow(), fast()]));
  return firstResult.status === "fulfilled" && secondResult.status === "fulfilled" &&
    firstResult.value + secondResult.value === 42;
}
