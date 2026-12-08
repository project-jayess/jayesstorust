# Native threads

`jayess:thread` uses the Rust standard library and supports both transpile-only and native builds.

```js
import * as thread from "jayess:thread";

function multiply(left, right) {
  return left * right;
}

function main() {
  const first = thread.spawn(multiply, [6, 4]);
  const second = thread.spawn(multiply, [6, 3]);
  return thread.join(first) + thread.join(second);
}
```

`spawn` takes a named function and a fixed array of arguments. The compiler specializes the function from the argument types. Numbers, booleans, strings, null, and fixed arrays and records of transferable values cross the boundary by value. Mixed and nullable types preserve their runtime variant. Strings and aggregates are reconstructed with thread-local ownership. Aliasing across the thread boundary is intentionally lost, so worker mutations affect only its copy.

`join` waits for the typed result and consumes the underlying join handle. A [Jayess exception](exceptions.md) from the worker is thrown again on the joining thread, where a surrounding `catch` can handle it. A native worker panic still causes a native panic at the join site. Joining again through any alias produces a runtime error.

`joinResult(handle)` also consumes the join handle and returns a record with `ok`, `value`, and `error`. On success, `ok` is true and `error` is null. On a [Jayess exception](thread-typed-throws.md), `ok` is false and `error` holds the transferred value. On a native panic, `error` is a diagnostic string. Rust's default panic hook still prints native worker panic diagnostics to stderr.

Workers may call other Jayess functions. The compiler rejects worker call paths that access module state or call external native dependencies, including the GUI. `sleep(milliseconds)` blocks the calling thread for whole nonnegative milliseconds. `hardwareConcurrency()` reports the available parallelism with a fallback of one. `currentId()` returns a string identifying the calling thread.

Workers can share [typed channels](channels.md) for nonblocking message exchange. Run `node custom-test/native-threads/run.js` for two numeric workers, `node custom-test/thread-transfer/run.js` for copied aggregates, or `node custom-test/thread-join-result/run.js` for checked failure handling.

Byte buffers and immutable sequences of transferable values can cross worker and channel boundaries by copy, including when nested inside a fixed array or record. A buffer mutation after spawning or sending leaves the transferred copy intact. Run `node custom-test/thread-buffer-transfer/run.js` to verify independent buffers and a sequence returned from a worker.

[Cancellation tokens](subprocess-cancellation.md) preserve identity and share cancellation state when passed as worker arguments or returned as worker results. This also applies to tokens nested in fixed arrays or records. Channel messages remain handle-free.
