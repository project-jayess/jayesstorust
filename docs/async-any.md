# First successful async task

`any(tasks)` from `jayess:async` returns the first successful outcome among
[local](async-local-selection.md), ready, timed, or native worker tasks.
Supply a fixed array or immutable
sequence of handles. If every task rejects, `any` rejects with an immutable
sequence of reasons in input order. An empty input rejects with an empty
sequence. Shared reasons retain their identity.

```js
import { any, delay, rejected, waitSync } from "jayess:async";

function main() {
  try {
    return waitSync(any([rejected("unavailable"), delay(42, 5)])) ?? 1;
  } catch {
    return 1;
  }
}
```

Use a local `catch` or [`catchError`](typed-task-rejections.md) to receive
the sequence. `array.isSequence(reason, example)` can narrow it for
iteration when `example` is an immutable sequence of the same reason type.

`any` uses the same [readiness and tie rules](async-scheduled-tasks.md) as
`race`. It captures the handles at the call site and validates them when
consumed. A valid selection consumes every input handle, including losing
tasks. An invalid selection, such as duplicate handles, leaves its inputs
available. Scheduled callbacks can run while the selection waits.

Run `node custom-test/async-any/run.js` to compare both compiler modes and
build the native probe. The executable saved under `dist/` prints `42` and
exits with status `42`.
