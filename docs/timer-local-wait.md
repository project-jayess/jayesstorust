# Cooperative timer completion waits

A timer's `done` task suspends while waiting for its deadline. A task
in the same local batch can run during that wait. Clearing the timer
wakes its waiter and returns the most recent callback result, or null
when no callback has completed.

```js
import { allSettledConcurrent, waitSync } from "jayess:async";
import { clearTimeout, setTimeout } from "jayess:timers";

async function cancelTimer(timer) {
  clearTimeout(timer);
  return 42;
}

function main() {
  const timer = setTimeout(() => 0, 60000);
  const [completion, peer] = waitSync(allSettledConcurrent([
    timer.done,
    cancelTimer(timer),
  ]));
  return completion.value === null ? (peer.value ?? 0) : 1;
}
```

Due callbacks run on the calling thread in deadline order. A timer
wait gives peer tasks a chance to run between callback dispatches.
An interval schedules another tick after the current callback completes.
An async callback can suspend while peers run. Dropping the wait releases
its registration. Clear the timer to cancel its scheduled or suspended
callback. [Async timer callbacks](async-timer-cooperation.md) · [Timer callbacks](timer-callbacks.md)

Run `node custom-test/timer-local-wait/run.js` to compare the Rust
output in both build modes. The executable in
`custom-test/timer-local-wait/dist/` checks timeout cancellation and
preserves the last interval result. It prints `42` and exits with status
`42`.
