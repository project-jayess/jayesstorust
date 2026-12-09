# Ready and timed tasks in async selection

`race`, `any`, `timeout`, `withTimeout`, `withCancellation`, and
`timeoutWithCancellation` accept `resolved`, `rejected`, `sleep`, and `delay`
tasks alongside [native worker tasks](async-spawn.md). Ready outcomes acquire
their completion time at creation. Sleep and delay acquire a deadline when
called and become ready at that deadline.

```js
import { delay, race, resolved, timeout, waitSync } from "jayess:async";

function main() {
  const ready = resolved(42);
  if (waitSync(timeout(ready, 0)) !== 42) { return 1; }

  const slow = delay(1, 5000);
  const fast = delay(42, 5);
  return waitSync(race([slow, fast]));
}
```

- A race compares recorded completion times across ready, timed, and worker inputs. Worker
  completions win exact ties with ready or timed tasks. Tied worker
  completions use publication order, and tied ready or timed tasks use
  their input order.
- A timed winner settles at its own deadline. While a selection is
  pending, the waiter can dispatch callbacks scheduled before its next
  deadline. A direct `await` or `waitSync` on a sleep or delay still
  dispatches callbacks due through that task's deadline.
- Tasks are consumed once, including losing timer handles. Ready or
  delayed values keep their identity. A selected rejection reaches the
  caller's `catch`.

See [local async selection](async-local-selection.md) for selecting
ordinary async calls and deferred compositions, and [local task
controls](async-local-controls.md) for wrapping them with a deadline or
cancellation token.

Run `node custom-test/async-scheduled-tasks/run.js` to compare both compiler
modes and save a native probe under `dist/`. It prints `42` and exits with
status `42`.
