# Subprocess pipeline deadlines and cancellation

`runPipelineSync` and `spawnPipeline` take an optional third argument
with `timeoutMillis`, a `cancellationToken`, or both.

```js
import { createCancellationToken, waitSync } from "jayess:async";
import { spawnPipeline } from "jayess:subprocess";

function summarize(producer, consumer) {
  const token = createCancellationToken();
  const task = spawnPipeline([
    { executable: producer, args: ["--raw"] },
    { executable: consumer, args: ["--summary"] }
  ], 65536, { timeoutMillis: 2000, cancellationToken: token });
  return waitSync(task);
}
```

The timeout is a nonnegative whole number of milliseconds. One clock
starts before launch and applies to the entire pipeline. Later stages
receive the remaining time. A zero timeout prevents the first child
from launching. A timeout throws `subprocess.runPipelineSync: pipeline timed out`
or `subprocess.spawnPipeline: pipeline timed out`, depending on the call.
[Rust monotonic time](https://doc.rust-lang.org/std/time/struct.Instant.html)

All aliases of the token share its cancellation reason. An already
cancelled token throws that reason before launch. Call `cancel` from
the caller of `spawnPipeline`, from a [timer callback](async-worker-timers.md)
while awaiting its task, or from a native worker while `runPipelineSync`
is running. Cancellation stops the pipeline and throws
the recorded reason. A cancellation recorded by the deadline takes
precedence when choosing between cancellation and timeout.

When a stage is active, the runner terminates and reaps the direct child
before collecting the result. A stage failure or output overflow still
reports its stage diagnostic. Descendants can keep inherited pipes open
and delay collection. [Process lifetime rules](subprocess.md#process-handles)

Run `node custom-test/subprocess-pipeline/run-controls.js` to compare
both compiler modes and build the native probe. The executable in the
probe's `dist/` directory prints `42` after checking cancellation and
the shared deadline.
