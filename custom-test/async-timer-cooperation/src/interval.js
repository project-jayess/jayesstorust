import { allSettledConcurrent, cancel, createCancellationToken, whenCancelled } from "jayess:async";
import { clearInterval, setInterval } from "jayess:timers";

async function tick(state, started, permit) {
  state.count = state.count + 1;
  if (state.count === 1) { return 42; }
  cancel(started, "second tick");
  await whenCancelled(permit);
  state.finished = true;
  return 0;
}

async function stop(timer, started, permit) {
  const signal = await whenCancelled(started);
  clearInterval(timer);
  cancel(permit, "stopped");
  return signal;
}

export async function checkInterval() {
  const state = { count: 0, finished: false };
  const started = createCancellationToken();
  const permit = createCancellationToken();
  const timer = setInterval(tick, 1, [state, started, permit]);
  const [done, peer] = await allSettledConcurrent([timer.done, stop(timer, started, permit)]);
  return done.value === 42 && peer.value === "second tick" && state.count === 2 && !state.finished;
}
