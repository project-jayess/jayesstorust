# Concurrent local async tasks

Use `allSettledConcurrent(tasks)` from `jayess:async` to run task bodies
on the same thread. It captures the task handles when called and starts
them in input order when consumed. It accepts a fixed array or an immutable
sequence and returns one settlement record per input in the original
order. Every handle is consumed once. [Settlement records](async-batch.md)

An ordinary async body can suspend when a timer, cancellation token, or
native worker is pending. While it waits, the scheduler can advance other
batch inputs and dispatch due timer callbacks. Pending locals and captures
remain available when the body resumes. A rejection reaches the surrounding
`catch`, and `finally` can await its own work before replaying a return or
exception.

```js
import { allSettledConcurrent, delay, waitSync } from "jayess:async";

async function read(value, milliseconds) {
  return await delay(value, milliseconds);
}

function main() {
  const [first, second] = waitSync(allSettledConcurrent([read(19, 10), read(23, 1)]));
  return (first.value ?? 0) + (second.value ?? 0);
}
```

Sequential batches, recovery, cleanup, retries, and async timer callbacks
can suspend at their awaits.
Synchronous work and explicit blocking calls such as `runNext()` run to
completion before returning to the surrounding scheduler. [Async timer callbacks](async-timer-cooperation.md)

The scheduler also runs [first-outcome and first-success selections](async-local-selection.md)
and [local deadline and cancellation controls](async-local-controls.md).

Run `node custom-test/async-local-scheduler/run.js` to compare transpile-only
Rust with the native build. The executable in `dist/` prints `42` after
checking local captures, worker wakeups, cancellation, and awaited cleanup.
