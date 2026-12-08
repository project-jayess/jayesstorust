# Typed exceptions from synchronous workers

`thread.join` rethrows a worker’s typed exception on the joining thread.
`thread.joinResult` instead puts the payload in the result’s `error`
field. Check `ok` to distinguish a thrown `null` from successful
completion.

```js
import { joinResult, spawn } from "jayess:thread";
import { isArray } from "jayess:array";

function fail(scores) { throw scores; }

function main() {
  const result = joinResult(spawn(fail, [[19, 23]]));
  const error = result.error;
  if (!result.ok && isArray(error)) {
    return error[0] + error[1];
  }
  return 1;
}
```

The compiler checks thrown values against the same [transfer rules](native-threads.md)
as worker arguments and results. Arrays and records are copied. Channels
and cancellation tokens can share their native state across threads.
Native Rust panics still produce diagnostic messages with `joinResult`
and remain outside Jayess catch handling with `join`.

`workqueue.joinAll` consumes the batch and rethrows its first failure
in input order. Run `node custom-test/thread-typed-throws/run.js` to
check both compiler modes and build the probe executable in `dist/`.
