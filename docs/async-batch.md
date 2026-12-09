# Collecting async tasks

Import `all` and `allSettled` from `jayess:async`. Both accept a fixed array
of task handles or an immutable sequence, such as the result of `jayess:iter`
`map`. A fixed array keeps each slot's result type. A sequence keeps its
sequence shape and uses the combined result type of its entries.

The helpers capture the input handles when called, then consume them in input
order when the returned task is awaited or passed to `waitSync`. Changing a
fixed array slot after the call leaves the captured handle in place. Empty
inputs yield empty results. Handles retain their single-use behavior.

- `all` yields the successful values. It propagates the first failure it
  encounters and leaves subsequent handles unconsumed.
- `allSettled` continues after a Jayess exception and yields a record for
  each handle. A record with `status === "fulfilled"` holds the returned
  `value` and a null `reason`. A record with `status === "rejected"` holds
  the [exception value](typed-task-rejections.md) in `reason` and has a null
  `value`. Use `status` to distinguish a successful null result from a
  rejection, including a null rejection. A Rust panic
  outside Jayess exception handling still propagates.

Ordinary async bodies run on the consuming thread. Explicitly spawned native
workers can make progress while the batch waits on earlier inputs.

Use `allSettledConcurrent` to let several local body tasks make progress in
the same batch. [Concurrent local tasks](async-local-scheduler.md)

```js
import { all, allSettled, rejected, resolved, waitSync } from "jayess:async";

function main() {
  const [score, label] = waitSync(all([resolved(42), resolved("ready")]));
  const [outcome] = waitSync(allSettled([rejected("unavailable")]));
  if (label === "ready" && outcome.reason === "unavailable") { return score; }
  return 1;
}
```

Run `node custom-test/async-batch/run.js` to compare transpile-only output
with the native build. The probe prints `42`, exits with status `42`, and
saves the executable under `custom-test/async-batch/dist/`.
