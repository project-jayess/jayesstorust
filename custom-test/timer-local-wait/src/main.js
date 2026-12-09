import { allSettledConcurrent, cancel, createCancellationToken, waitSync, whenCancelled } from "jayess:async";
import { clearInterval, clearTimeout, runNext, setInterval, setTimeout } from "jayess:timers";
import { print } from "jayess:console";

async function release(timer) {
  clearTimeout(timer);
  return 19;
}

async function pendingTimeout() {
  const timer = setTimeout(() => 0, 60000);
  const [settled, peer] = await allSettledConcurrent([timer.done, release(timer)]);
  if (settled.status !== "fulfilled" || settled.value !== null) { return 0; }
  return peer.value ?? 0;
}

function tick(state, notice) {
  state.count = state.count + 1;
  cancel(notice, "tick");
  return 23;
}

async function stopAfterTick(timer, notice) {
  const message = await whenCancelled(notice);
  clearInterval(timer);
  return message;
}

async function intervalResult() {
  const state = { count: 0 };
  const notice = createCancellationToken();
  const timer = setInterval(tick, 2, [state, notice]);
  const [settled, peer] = await allSettledConcurrent([timer.done, stopAfterTick(timer, notice)]);
  if (peer.value !== "tick" || state.count !== 1) { return 0; }
  return settled.value ?? 0;
}

function main() {
  const total = waitSync(pendingTimeout()) + waitSync(intervalResult());
  if (runNext()) { return 1; }
  print(total);
  return total;
}
