# Standalone task selection and cancellation

`race(tasks)` settles with the first outcome. `any(tasks)` waits for the
first success and rejects with reasons in input order when every task
rejects. Both snapshot a fixed array or immutable sequence of task
handles when called. Consumption validates all handles before taking any
of them. A valid selection consumes every handle, including aliases of
losing tasks.

`resolved` and `rejected` record when they are created. `sleep` and
`delay` record their deadlines. A selection checks ready scheduled
outcomes in timestamp order, with input order breaking ties. It then
polls async bodies in input order and drops losing bodies when it settles.

```js
import { delay, race, waitSync } from "jayess:async";

function main() {
  return waitSync(race([delay(42, 0), delay(0, 5000)]));
}
```

`createCancellationToken` creates a shared token. `cancel` records the
first reason. `isCancelled`, `cancellationReason`, and
`isCancellationToken` inspect it. `whenCancelled` and
`sleepWithCancellation` can suspend while sibling local tasks progress.
`timeout`, `withTimeout`, `withCancellation`, and
`timeoutWithCancellation` settle one task using the same recorded
deadline and cancellation ordering as the Node-hosted compiler.

The standalone scheduler currently drives local tasks and scheduled
outcomes. Native worker and timer callback integration remains tracked
in the checklist. [Task control ordering](async-worker-controls.md)

Run `node custom-test/standalone-task-selection/run.js` to compare both
file APIs and save the executable under the probe's `dist/` directory.
