# Inferred async rejections and worker transfer

An escaping `throw value` inside an async body adds the value’s type to
the task’s possible rejection reasons. An uncaught rejection from
`await` or `waitSync` in that body also becomes a rejection of its task.
A local catch can handle the value before it escapes, and cleanup can
replace a pending rejection.

When a conditional selects between tasks with the same success type,
the selected task carries the possible rejection reasons from both branches.
[Recursive async calls](recursive-throws.md) infer rejection types
alongside their stable success shape.

```js
import { spawn, waitSync } from "jayess:async";
import { isArray } from "jayess:array";

async function validate(scores) {
  if (scores[0] < 20) { throw scores; }
  return scores[0] + scores[1];
}

function main() {
  try { return waitSync(spawn(validate, [[19, 23]])); }
  catch (reason) {
    if (isArray(reason)) { return reason[0] + reason[1]; }
    return 1;
  }
}
```

On the consuming thread, a rejection preserves the original shared
value. When using `spawn`, the worker copies rejection data according
to the [native thread transfer rules](native-threads.md). Shared
channels and cancellation tokens retain their native state. The
compiler checks transferability alongside the worker’s arguments and
result. Catch bindings can still receive string failures.

Run `node custom-test/async-worker-rejections/run.js` to compare the
generated Rust in both compiler modes and build the native probe. The
executable prints `42` and exits with status `42`.
