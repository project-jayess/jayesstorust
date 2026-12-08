# Typed exceptions in generators

A synchronous generator can throw a typed value to a `catch` in its own
body. The catch binding includes the thrown types and can also receive a
string exception from a call. A handler may yield before reading or
rethrowing the value. Normal `finally` cleanup can yield while a payload
is pending, and a throw from cleanup replaces the pending outcome.

```js
import { isArray } from "jayess:array";

function* scores(payload) {
  try {
    try {
      yield 0;
      throw payload;
    } finally {
      yield 1;
    }
  } catch (value) {
    if (isArray(value)) {
      yield value[0] + value[1];
    }
  }
}

function main() {
  var result = 0;
  for (const score of scores([19, 23])) { result = score ?? result; }
  return result;
}
```

A type guard on an immutable catch binding remains valid across a `yield`.
Shared payloads keep their identity. The compiler uses the same cycle-safe
storage rules as [generator completion values](generator-iterator-completion.md)
because a suspended handler or cleanup can retain the payload. Dropping the
generator during cleanup releases its pending exception.

Use strings for propagation across a call or a generator delegation
boundary. [Local catches in ordinary and async functions](local-exceptions.md)
follow the same typed rethrow rules within their own bodies.

Run `node custom-test/generator-local-exceptions/run.js` to compare the two
compiler modes and build a probe. Its executable is saved under `dist/`,
prints `42`, and exits with status `42`.
