# Async sleep and delay

Import `sleep(milliseconds)` and `delay(value, milliseconds)` from
`jayess:async`. Sleep yields `null`. Delay yields the supplied value with
its original type and identity. Both evaluate their arguments and establish
their deadline when called.

When `await` or `waitSync` consumes the task, it waits for the remainder of
the delay. The task also dispatches callbacks due by its deadline on the
consuming thread. Callbacks with later deadlines stay queued. These helpers
use the same queue as [`jayess:timers`](timer-callbacks.md).

The duration must be finite, nonnegative, and representable by the native
timer. Invalid durations throw at the call site. Each returned task can
be consumed once.

```js
import { delay, waitSync } from "jayess:async";

function main() {
  return waitSync(delay(42, 10));
}
```

The compiler includes the timer runtime for timed helpers reachable in
standalone source or through project imports. Untimed `jayess:async` calls
can use [ready tasks and recovery](async-composition.md) independently.

Use [task selection](async-scheduled-tasks.md) to combine sleeps and delays
with ready outcomes, native workers, deadlines, or a cancellation token.

Run `node custom-test/async-timing/run.js` to verify both compiler modes.
The native probe checks argument evaluation order, deadline-limited timer
dispatch, and invalid durations. It prints `42`, exits with status `42`,
and saves the executable in the probe's `dist/` directory.
