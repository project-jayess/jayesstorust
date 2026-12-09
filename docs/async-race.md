# Race async tasks

`race(tasks)` from `jayess:async` returns a one-shot task that settles with
the first outcome, including a rejection. Pass a nonempty fixed
array or immutable sequence of distinct task handles. The result type
combines the possible task result types.

```js
import { race, spawn, waitSync } from "jayess:async";
import { create, receiveWithin, send } from "jayess:channel";
import { setTimeout } from "jayess:timers";

async function score(gate, value) {
  if (receiveWithin(gate, 5000) !== true) { throw "worker deadline"; }
  return value;
}

function main() {
  const firstGate = create(false);
  const secondGate = create(false);
  const first = spawn(score, [firstGate, 7]);
  const second = spawn(score, [secondGate, 42]);
  setTimeout(gate => send(gate, true), 5, [secondGate]);
  const winner = waitSync(race([first, second]));
  send(firstGate, true);
  return winner;
}
```

- `race` captures the current handles in a fixed array at the call site.
- `await` or `waitSync` validates the inputs before taking their handles.
  Empty sequences, duplicate handles, consumed handles, and tasks that
  lack selectable work reject without consuming any input.
- Supported inputs include [ready and timed tasks](async-scheduled-tasks.md),
  `spawn`, `spawnPipeline`, and direct background filesystem tasks such as
  `readText`. [Local async calls and compositions](async-local-selection.md)
  run on the consuming scheduler and can suspend at an await.
- The selector orders ready worker and timed outcomes by their recorded
  completion time or deadline. While waiting, the consuming thread
  dispatches due timer callbacks.
- Once a race takes its inputs, every alias is consumed. Losing `spawn`
  workers and filesystem operations can finish independently. Dropping a
  losing pipeline task releases its cancellation control handle.

Run `node custom-test/async-race/run.js` to compare the Rust from both
compiler modes and build a probe that prints `42` and exits with status
`42`. The runner saves the executable in `custom-test/async-race/dist/`.
