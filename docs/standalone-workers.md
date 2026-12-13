# Native workers in the standalone compiler

Use `spawn` from `jayess:thread` for a synchronous function or from
`jayess:async` for a task-returning function. Both take a named Jayess
function and a fixed array of arguments.

```js
import * as thread from "jayess:thread";
import * as jobs from "jayess:async";

function score(base) {
  return base + 19;
}

async function later(base) {
  await jobs.sleep(1);
  return base + 23;
}

function main() {
  const first = thread.spawn(score, [0]);
  const second = jobs.spawn(later, [0]);
  return thread.join(first) + jobs.waitSync(second);
}
```

Arguments, results, and thrown values cross the thread boundary through
copies of scalars, byte buffers, immutable sequences, and fixed arrays and
records. Cancellation tokens and [channels](standalone-worker-queues.md)
share their native state. The compiler
checks worker function references transitively for access to module state
and Rust imports. The generated program checks the actual transfer values.

`join` and `joinResult` consume a thread handle through all aliases.
`join` rethrows the worker's Jayess exception. `joinResult` returns
`{ ok, value, error }`. The task from `jayess:async.spawn` participates
in selection, timeouts, and cancellation. A timed-out or cancelled wait
can leave its worker running.

Run `node custom-test/standalone-workers/run.js` to build the native
probe under `dist/`. It prints `42` after checking copies, exception
transfer, and worker selection.
