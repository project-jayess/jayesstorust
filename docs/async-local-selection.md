# Select outcomes from local async tasks

`race` and `any` from `jayess:async` accept local async tasks alongside
ready, timed, and native worker tasks. The selection starts when
awaited or consumed by `waitSync`. It can suspend within a concurrent
batch while other bodies make progress.

```js
import { race, sleep, waitSync } from "jayess:async";

async function score(value, milliseconds) {
  await sleep(milliseconds);
  return value;
}

function main() {
  return waitSync(race([score(0, 60000), score(42, 0)]));
}
```

At each poll, the selector considers scheduled tasks that are already
ready in [recorded completion order](async-scheduled-tasks.md). It then
polls eligible local bodies in input order until one settles. A local
body can yield control at a pending await. `race` uses the first result
or rejection. `any` skips rejected tasks and collects reasons in input
order if every task rejects.

The selector checks that handles are distinct and unconsumed before it
takes them. When a winner is selected, it drops pending local bodies
and releases their captured values. Source code after the suspension,
including cleanup that the body has yet to enter or finish, is skipped.
Native workers can finish independently. The scheduler also supports
[deadlines and cancellation for local tasks](async-local-controls.md).

Run `node custom-test/async-local-selection/run.js` to compare the Rust
projects from both compiler modes. The executable under
`custom-test/async-local-selection/dist/` prints `42` and exits with
status `42` after verifying local races, nested waits, and ordered reasons.
