# Deadlines and cancellation for local async tasks

`timeout`, `withTimeout`, `withCancellation`, and
`timeoutWithCancellation` from `jayess:async` can wrap an ordinary async
call. The control is itself an awaitable task and uses the shared
scheduler. Other bodies in a concurrent batch can run while the
controlled task is suspended.

```js
import { sleep, timeout, waitSync } from "jayess:async";

async function score() {
  await sleep(0);
  return 42;
}

function main() {
  return waitSync(timeout(score(), 1000));
}
```

The timeout clock starts when the caller creates the control. The
control takes the input handle when consumed. An already expired
deadline or earlier cancellation takes precedence before the first
poll. Completion of a local body is recorded when its poll returns.
The scheduler observes deadlines and cancellations between polls.

A cutoff consumes the input alias and releases the pending local body,
including its captured state. Work that the body already performed
keeps its effects. Code after the suspension, including remaining
source-level cleanup, is skipped. Ready, timed, and native worker tasks
use their recorded readiness and the same ordering among outcomes.
See [task control ordering](async-worker-controls.md).

Run `node custom-test/async-local-controls/run.js` to compare both
compiler modes and build the native probe. The executable in
`custom-test/async-local-controls/dist/` checks deadlines before and
during suspension, peer cancellation, and typed rejections. It prints
`42` and exits with status `42`.
