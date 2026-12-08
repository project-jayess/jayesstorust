# Values thrown to a local catch

A `throw` inside a `try` can carry a number, boolean, `null`, or a shared
Jayess value to a `catch` in the same ordinary or async function body.
The catch binding retains the possible payload types, including strings
so it can still receive ordinary exceptions from calls in the protected
block.

```js
import { isArray } from "jayess:array";

function main() {
  const scores = [19, 23];
  try {
    throw scores;
  } catch (value) {
    if (isArray(value)) {
      return value[0] + value[1];
    }
    return 1;
  }
}
```

`isArray` narrows this binding to the thrown array. Use the existing
`isFinite` or `isInteger` guards from `jayess:number` for numeric payloads
that satisfy those predicates. A shared payload retains its identity, so
writes through a caught array are visible through other references to it.

A handler can rethrow to an outer catch in the same function. A pending
payload survives normal `finally` cleanup, and a transfer from cleanup
replaces the pending outcome. A binding-free `catch` releases the payload
before running its body. Rust panics continue to unwind through typed
catches.

[Ordinary calls](typed-function-throws.md) carry inferred throw types to
the caller. [Thread joins](thread-typed-throws.md) transfer supported
values. [Async bodies](async-worker-rejections.md) turn escaping throws
into typed task rejections.
[Synchronous generator catches](generator-local-exceptions.md) can retain
cycle-safe payloads through `yield`.

Run `node custom-test/local-exceptions/run.js` to compare both compiler
modes and run the native probe. It prints `42`, exits with status `42`,
and saves the executable in the probe's `dist/` directory.
