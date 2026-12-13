# Async functions in the standalone compiler

Async declarations, anonymous async functions, and async arrows return a task
when called. Arguments and defaults run at the call site. The body runs on
the consuming thread when an async body awaits the task or synchronous code
calls `waitSync`. Keep `main` synchronous.

```js
import { delay, waitSync } from "jayess:async";
import { print } from "jayess:console";

async function read(amount = 19) {
  return await delay(amount, 5);
}

function main() {
  const combine = async amount => (await read()) + amount;
  print(waitSync(combine(23)));
}
```

Each task can be consumed once across all its aliases. A deferred body
retains its captures after the declaring scope exits, including changes to
mutable bindings before consumption. Assignments that would create a cycle
through a pending task raise a storage error.

`resolved(value)` and `rejected(value)` preserve the supplied value's identity.
`sleep(milliseconds)` and `delay(value, milliseconds)` establish a deadline
when called. They suspend the consuming async body until the deadline.
`sleep` yields `null`, and `delay` yields its value. An awaited rejection
reaches the surrounding `catch`. An awaited `finally` completes before a
pending return, exception, break, or continue resumes.

Use recovery, cleanup, retries, task batches, and cancellation to
compose local tasks. Timer callbacks and native workers remain available
through the Node-hosted compiler.
[Standalone task composition](standalone-async-batches.md) · [Standalone task selection](standalone-task-selection.md)

Run the standalone probe to compare the generated Rust from both file
APIs. It runs a native program that prints `42` and saves the executable
under the probe's `dist/` directory.

```sh
node custom-test/standalone-async/run.js
```
