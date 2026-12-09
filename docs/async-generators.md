# Async generators

An `async function* name(...)` creates an async iterator when called.
Its body runs when a pull is consumed. `await` waits on a Jayess task
and `yield` publishes an item before suspending the body. Async
generator expressions and instance and static `async *method(...)`
declarations use the same iterator.

```js
import { delay, waitSync } from "jayess:async";
import { completion } from "jayess:iterator";

async function* points() {
  yield await delay(19, 1);
  yield await delay(23, 1);
  return "complete";
}

async function totalPoints() {
  const cursor = points();
  var total = 0;
  for await (const point of cursor) {
    total = total + point;
  }
  return completion(cursor).value === "complete" ? total : 1;
}

function main() {
  return waitSync(totalPoints());
}
```

Use `for await (const value of cursor)` in async bodies or during
module initialization. The loop pulls one item at a time. A break
leaves the cursor available for a later pull. A yielded `null` is a
regular item, and a yield expression resumes with `null`.
Use [`receive(yield item, example)`](generator-input.md) to read the value
supplied to `await next(cursor, value)`.

`yield*` delegates to a supported synchronous iterable or async
iterator. The expression can read the delegate's completion when it
finishes. Awaited or yielding `finally` blocks run during normal
completion and failure before a pending return or exception is replayed.
[Async iterator pulls](async-iterator-pulls.md)

Run `node custom-test/async-generators/run.js` to compare
transpile-only Rust with the native build. The executable in `dist/`
prints `42` after checking inherited methods, delegation, cleanup,
typed failures, and resumable pulls.
