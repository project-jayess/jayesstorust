import { allSettledConcurrent, cancel, createCancellationToken, sleep, waitSync, whenCancelled } from "jayess:async";
import { print } from "jayess:console";
import { runNext, setTimeout } from "jayess:timers";
import { checkInterval } from "./interval.js";
import { checkResumption } from "./resume.js";

async function callback(started, permit) {
  cancel(started, "started");
  const signal = await whenCancelled(permit);
  if (signal === "fail") { throw "timer rejected"; }
  return 19;
}

async function release(started, permit, signal) {
  if ((await whenCancelled(started)) !== "started") { return 0; }
  cancel(permit, signal);
  return 23;
}

async function handoff(signal) {
  const started = createCancellationToken();
  const permit = createCancellationToken();
  const timer = setTimeout(callback, 0, [started, permit]);
  const [done, peer] = await allSettledConcurrent([timer.done, release(started, permit, signal)]);
  if (signal === "fail") {
    return done.status === "rejected" && done.reason === "timer rejected" && peer.value === 23;
  }
  return done.value === 19 && peer.value === 23;
}

async function dispatchDuringSleep() {
  const started = createCancellationToken();
  const permit = createCancellationToken();
  const timer = setTimeout(callback, 0, [started, permit]);
  await sleep(0);
  if ((await whenCancelled(started)) !== "started") { return false; }
  cancel(permit, "go");
  return (await timer.done) === 19;
}

function main() {
  if (!waitSync(handoff("go")) || !waitSync(handoff("fail"))) { return 1; }
  if (!waitSync(dispatchDuringSleep()) || !waitSync(checkInterval())) { return 2; }
  if (!checkResumption() || runNext()) { return 3; }
  print(42);
  return 42;
}
