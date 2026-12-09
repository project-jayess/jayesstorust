# Cooperative async timer callbacks

An async callback registered with `setTimeout` or `setInterval` can suspend
on the local scheduler. Other local tasks and due timers can run while it
waits. Each interval starts its next tick after its current callback
completes, so ticks of the same interval run in sequence.

```js
import { cancel, createCancellationToken, waitSync, whenCancelled } from "jayess:async";
import { setTimeout } from "jayess:timers";

async function score(permit) {
  await whenCancelled(permit);
  return 42;
}

async function mainTask() {
  const permit = createCancellationToken();
  const timer = setTimeout(score, 0, [permit]);
  setTimeout((token) => { cancel(token, "ready"); }, 1, [permit]);
  return (await timer.done) ?? 0;
}

function main() {
  return waitSync(mainTask());
}
```

When the local scheduler starts an async callback, its result or
rejection belongs to that timer's `done` task. An awaited sleep can finish
once the callbacks due by its deadline have started. A suspended callback
can keep running when another local task drives the scheduler.

Clearing a suspended timer releases the pending callback and wakes its
`done` waiter with the most recent completed result, or null. An abandoned
wait releases only the waiter. `runNext()` resumes an active callback or
starts the earliest scheduled timer and waits for that firing to finish.
String errors from that synchronous firing propagate to its caller.
Non-string failures reject the timer's `done` task. [Typed timer failures](timer-typed-failures.md)

Run `node custom-test/async-timer-cooperation/run.js` to compare both
compiler modes and build the native probe. It checks peer handoff,
rejections, interval cancellation, and resumption after a wait is
abandoned. The executable prints `42` and exits with status `42`.
