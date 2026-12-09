# Waiting for cancellation

Import `whenCancelled(token)` and `sleepWithCancellation(milliseconds, token)`
from `jayess:async`. Both return single-use tasks. They use the same
[shared tokens](subprocess-cancellation.md) as subprocesses and native
workers.

- `whenCancelled` returns the reason recorded by the first cancellation.
  It can observe cancellation that happened before the task was consumed.
- `sleepWithCancellation` returns `null` when its deadline arrives. If the
  token is cancelled by that deadline, the task throws the recorded reason.
  The call evaluates both arguments once, checks the duration, and establishes
  the deadline. [Duration rules](async-timing.md)

While a task is pending, its waiter dispatches due timer callbacks on the
current thread. Cancellation stops the wait and can wake it from a native
worker. Callbacks with deadlines after a cancellable sleep's deadline stay
queued.

Cancellation waits can suspend while sibling tasks proceed on the same
thread. [Concurrent local tasks](async-local-scheduler.md)

Use [`withCancellation` or `timeoutWithCancellation`](async-worker-controls.md)
to apply the same token to a task started on a native worker.

```js
import { cancel, createCancellationToken, waitSync, whenCancelled } from "jayess:async";
import { setTimeout } from "jayess:timers";

function main() {
  const token = createCancellationToken();
  const stopped = whenCancelled(token);
  setTimeout(active => { cancel(active, "stop"); }, 0, [token]);
  return waitSync(stopped) === "stop" ? 42 : 1;
}
```

Run `node custom-test/async-cancellation/run.js` to verify callback
dispatch, worker wakeup, and deadline ordering in both build modes. The
executable prints `42`, exits with status `42`, and is saved under
`custom-test/async-cancellation/dist/`.
