# Ready tasks, recovery, and cleanup

Import these helpers from `jayess:async`.

| Helper | Behavior |
| --- | --- |
| `resolved(value)` | Returns a typed task that yields the supplied value when consumed. Shared values retain their identity. |
| `rejected(value)` | Returns a task that rejects with the supplied typed value when consumed. Its success type is `null`. |
| `isAsync(value)` | Checks whether the value is a task, including a consumed task. It narrows task alternatives inside a branch. |
| `catchError(task, callback)` | Retains a successful result or calls the recovery callback with the caught rejection. |
| `finallyDo(task, callback)` | Calls a zero-argument cleanup callback after settlement. Cleanup success preserves the original result or exception. Cleanup failure becomes the new exception. |
| `retry(callback, count)` | Runs a zero-argument callback up to `count` times. Returns the first successful value or propagates the last Jayess exception. |

The composition helpers capture their inputs when called and consume the
source task when the composed task is awaited or passed to `waitSync`.
Each task keeps its existing single-use behavior. Both callbacks may
return an ordinary value or a task. A recovery task is awaited once, and
the result type includes the possible recovery values. Cleanup return
values are discarded after any cleanup task finishes.

Pending awaits in recovery, cleanup, and retry tasks can suspend within a
concurrent batch. [Concurrent local tasks](async-local-scheduler.md)

[Typed task rejections](typed-task-rejections.md) retain their value and
identity through recovery and cleanup. A typed throw in a recovery,
cleanup, or retry callback becomes a rejection of the composed task.

`retry` requires a positive safe integer attempt count and checks it at
the call site. It invokes the callback only when the returned task is
consumed. Each attempt accepts a direct value or awaits a returned task
before starting the next attempt. A Rust panic passes through immediately.

```js
import { catchError, finallyDo, rejected, resolved, waitSync } from "jayess:async";

function main() {
  const task = catchError(rejected("retry"), message => {
    if (message === "retry") { return resolved(42); }
    return 0;
  });
  return waitSync(finallyDo(task, () => null)) ?? 0;
}
```

Run `node custom-test/async-composition/run.js` to compare transpile-only
output with the native build. The executable prints `42`, exits with
status `42`, and is saved in the probe's `dist/` directory.

Run `node custom-test/async-retry/run.js` to verify synchronous exceptions,
failed tasks, eventual success, and attempt exhaustion in both modes.
