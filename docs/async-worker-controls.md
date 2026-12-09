# Timeouts and cancellation for selectable async tasks

Use the controls from `jayess:async` with ready, timed, local, and native
worker tasks. Native workers include `spawn`, `spawnPipeline`, and direct
background filesystem operations such as `readText`.
[Ready and timed tasks](async-scheduled-tasks.md) · [Local task controls](async-local-controls.md)

| Control | Outcome |
| --- | --- |
| `timeout(task, milliseconds)` or `withTimeout(task, milliseconds)` | Keep the task's result or rejection if it arrives by the deadline. Otherwise throw `"Jayess async operation timed out"`. |
| `withCancellation(task, token)` | Keep the task's outcome if it arrives first. Earlier cancellation throws the token's recorded reason. |
| `timeoutWithCancellation(task, milliseconds, token)` | Settle from the earliest task completion, cancellation, or deadline. |

```js
import { spawn, timeout, waitSync } from "jayess:async";
import { create, receiveWithin, send } from "jayess:channel";
import { setTimeout } from "jayess:timers";

async function score(gate) {
  if (receiveWithin(gate, 5000) !== true) { throw "worker gate elapsed"; }
  return 42;
}

function main() {
  const gate = create(false);
  const pending = timeout(spawn(score, [gate]), 1000);
  setTimeout(active => send(active, true), 5, [gate]);
  return waitSync(pending);
}
```

- Calling a control evaluates its arguments once and establishes any
  deadline. Durations follow the [async timing rules](async-timing.md).
- `await` or `waitSync` validates and consumes the input handle. All its
  aliases become consumed. A deferred blocking task requires known
  readiness and stays available when validation fails.
- The waiter compares recorded times, including events that happened before
  consumption. Ties give priority to cancellation, then task completion,
  then the deadline. Due timer callbacks can run on the consuming thread
  while it waits.
- A suspended local body is dropped if a control settles first.
  An explicit `spawn` worker or a background filesystem operation can
  continue after the wait ends. A timed-out or cancelled pipeline drops
  its control handle, which requests that its subprocesses stop.

Run `node custom-test/async-worker-controls/run.js` to compare both compiler
modes and build the probe. Its executable is saved under `dist/`, prints
`42`, and exits with status `42`.
