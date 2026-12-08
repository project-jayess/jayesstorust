# Async tasks in generator completion

A generator can return a cycle-safe async task directly or in a fixed
record or array. Read it with `iterator.completion(handle, example)`
after the generator finishes. The example's result and rejection types
must match the returned task.

```js
import { delay, waitSync } from "jayess:async";
import { completion, next } from "jayess:iterator";

function* keep(task) {
  try { return task; }
  finally { yield "cleanup"; }
}

function main() {
  const task = delay(42, 0);
  const handle = keep(task);
  next(handle); // Yields "cleanup".
  next(handle); // Finishes and publishes the task.
  const result = completion(handle, task);
  const returned = result.value;
  if (returned === null) { return 1; }
  return waitSync(returned);
}
```

Completion holds the original task. Waiting on either alias consumes it
for both aliases. Typed rejections still reach the caller's `catch`, and
`return yield* source` forwards the task through delegation.

Ready and delayed tasks qualify when their captured values can be safely
retained by a generator. Timed sleeps, cancellation waits, and native
worker tasks also qualify. Batch and selection helpers qualify when all
of their inputs qualify. Timeout and cancellation controls preserve this
property from their input. [Deferred function bodies and task callbacks](generator-deferred-completion.md)
qualify when the compiler verifies their captures. A branch loses the
storage guarantee if it can select a task without it.

Run `node custom-test/generator-task-completion/run.js` to compare both
compiler modes and run the native probe. The saved executable in
`custom-test/generator-task-completion/dist/` prints `42`.
