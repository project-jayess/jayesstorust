# Bounded subprocess pipelines

`jayess:subprocess.runPipelineSync(stages, maxOutputBytes)` runs a
nonempty fixed array or immutable sequence of stages. Each stage is a
record with an `executable` string and an `args` array of strings.
The compiler passes both to the native command separately.
[Rust command arguments](https://doc.rust-lang.org/std/process/struct.Command.html#method.args)

```js
import { runPipelineSync } from "jayess:subprocess";

function summarize(producer, consumer) {
  return runPipelineSync([
    { executable: producer, args: ["--raw"] },
    { executable: consumer, args: ["--summary"] }
  ], 65536);
}
```

The first stage receives empty input. Each stage finishes before the
next one starts. Its stdout becomes the next stage's stdin as raw bytes.
The final stage's stdout is returned as a Jayess byte buffer.

`maxOutputBytes` applies to stdout and stderr separately for each stage.
It must be a nonnegative safe integer below the platform's `usize::MAX`.
An exact fit succeeds. The capture reads at most one extra byte to detect
overflow, then requests termination of the direct child and throws an
error with the one-based stage number and stream name. Launch errors and
unsuccessful exits also stop the pipeline. Failure messages include the
exit status when available and replace invalid UTF-8 in stderr.
[Rust bounded reads](https://doc.rust-lang.org/std/io/trait.Read.html#method.take)

`spawnPipeline(stages, maxOutputBytes)` starts the pipeline in the
background and returns a one-shot task. The commands and arguments are
captured before it starts. Use `await` or `waitSync` to collect its bytes
or catch a stage failure. Dropping the last task alias requests termination
of the active direct child while the parent remains running. Descendants
can keep inherited pipes open and delay collection.
[Subprocess lifetime rules](subprocess.md#process-handles)

Both functions accept [pipeline deadlines and cancellation](subprocess-pipeline-controls.md)
through a third options argument.

Run `node custom-test/subprocess-pipeline/run.js` to verify both compiler
modes and save the native probe under `custom-test/subprocess-pipeline/dist/`.
Run the executable from a writable directory. It prints `42` and exits
with status `42` on success.
