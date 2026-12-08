# Waiting for native workers with scheduled callbacks

Waiting for a task from `jayess:async.spawn`, `jayess:fs/background`, or
`jayess:subprocess.spawnPipeline` drives the timer queue on the thread
consuming the task. A due callback runs on that thread and can signal a
native worker through a shared channel. The worker completion signal
wakes the consumer even when the next timer is scheduled far in the future.
Future timers stay queued after collection.

[HTTP requests](http-scheduled-client.md) and TCP connection helpers with
timeout or cancellation controls use the same timer-aware wait.

```js
import { spawn, waitSync } from "jayess:async";
import { create, receiveWithin, send } from "jayess:channel";
import { setTimeout } from "jayess:timers";

async function score(gate) {
  if (receiveWithin(gate, 3000) !== true) { throw "release timed out"; }
  return 42;
}

function release(gate) {
  send(gate, true);
}

function main() {
  const gate = create(false);
  const task = spawn(score, [gate]);
  setTimeout(release, 15, [gate]);
  return waitSync(task);
}
```

`await` and `waitSync` both consume the task once and propagate the worker's
outcome. An async timer callback can await a worker and let other due timers
run while it waits. If a scheduled callback throws into a worker wait, the
exception reaches the consumer. An explicit async worker or background
filesystem operation continues independently. A subprocess pipeline stops
when unwinding drops its task's control handle.

Run `node custom-test/async-worker-timers/run.js` to compare source-only
output with the native build. The executable in `dist/` prints `42` and
exits with status `42`.
