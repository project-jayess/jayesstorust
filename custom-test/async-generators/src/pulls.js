import { allSettledConcurrent, cancel, createCancellationToken, race, whenCancelled } from "jayess:async";
import { completion, next } from "jayess:iterator";

async function* parked(state, started, permit) {
  state.starts = state.starts + 1;
  cancel(started, "started");
  await whenCancelled(permit);
  yield 42;
}

async function unlock(started, permit) {
  await whenCancelled(started);
  cancel(permit, "released");
}

export async function checkPulls() {
  const gate = createCancellationToken();
  const started = createCancellationToken();
  const state = { starts: 0 };
  const cursor = parked(state, started, gate);
  const alias = cursor;
  const [first, conflict] = await allSettledConcurrent([next(cursor), next(alias), unlock(started, gate)]);
  if (first.value?.value !== 42 || conflict.reason !== "iterator.next: an async pull is already active") { return false; }
  if (!(await next(alias)).done || state.starts !== 1) { return false; }

  const released = createCancellationToken();
  const waiting = createCancellationToken();
  const retry = parked(state, waiting, released);
  const outcome = await race([next(retry), whenCancelled(waiting)]);
  if (outcome !== "started" || completion(retry).done || state.starts !== 2) { return false; }
  cancel(released, "resume");
  return (await next(retry)).value === 42 && state.starts === 2;
}
