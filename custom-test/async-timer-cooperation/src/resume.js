import { cancel, createCancellationToken, race, waitSync, whenCancelled } from "jayess:async";
import { runNext, setTimeout } from "jayess:timers";

async function pause(state, started, permit) {
  cancel(started, "started");
  await whenCancelled(permit);
  state.completed = true;
}

async function pauseTimer(state, permit) {
  const started = createCancellationToken();
  const timer = setTimeout(pause, 0, [state, started, permit]);
  return await race([timer.done, whenCancelled(started)]);
}

export function checkResumption() {
  const permit = createCancellationToken();
  const state = { completed: false };
  if (waitSync(pauseTimer(state, permit)) !== "started" || state.completed) { return false; }
  cancel(permit, "resume");
  return runNext() && state.completed;
}
