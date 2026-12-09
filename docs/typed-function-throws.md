# Typed throws across function calls

Jayess infers the types of thrown values that escape ordinary functions
and closures. A catch around the call receives the value. In the same
thread, a thrown array or object keeps its identity.

```js
import { isArray } from "jayess:array";

function fail(scores) { throw scores; }

function main() {
  const scores = [19, 23];
  const attempt = () => fail(scores);
  try { attempt(); return 1; }
  catch (reason) {
    if (isArray(reason) && reason === scores) {
      return reason[0] + reason[1];
    }
    return 2;
  }
}
```

A catch can also receive string errors. Use type guards when the
handler needs a specific shape. A throw intercepted by a local handler
or replaced by a `finally` return need not reach the caller. A typed
throw escaping an async body becomes a task rejection.

An uncaught typed throw exits the program with status `1`. The
diagnostic shows a scalar value or a description of its type.
[Recursive call cycles](recursive-throws.md) can propagate stable
payload types. Generator pulls and native callback APIs without typed
failure handling require a local catch. Checked C exports using
`catchExportErrors` report a typed exception through the status record’s
error text.

[Array and iterator callbacks](callback-throws.md) can propagate typed
throws through their synchronous invocation to the caller.

Run `node custom-test/typed-function-throws/run.js` to compare both
compiler modes and build the native probe. It prints `42` and saves the
executable in the probe’s `dist/` directory.
