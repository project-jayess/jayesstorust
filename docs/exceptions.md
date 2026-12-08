# Exceptions

Use `throw` with a string to exit the current computation and pass its message to an enclosing `catch`. The value must start on the same line as `throw`.

```js
import * as console from "jayess:console";

function check(ready) {
  if (!ready) { throw "not ready"; }
  return 42;
}

function main() {
  try {
    return check(false);
  } catch (message) {
    console.error(message);
    return 1;
  }
}
```

String-only catches bind a block-scoped string. Catches can also receive [typed values from local throws](local-exceptions.md) and [function calls](typed-function-throws.md). A handler can return or throw again. A return from the protected block exits the enclosing function. An uncaught Jayess exception prints a diagnostic to stderr and exits with status 1. Native Rust panics are outside Jayess catch handling.

For a worker, [`thread.join`](thread-typed-throws.md) rethrows a transferable exception on the joining thread. Use `thread.joinResult` to receive the thrown value in its `error` field.

## Cleanup with finally

Use `try/finally` or `try/catch/finally` for cleanup. The cleanup runs when the protected block or its handler completes, including through `return`, `throw`, `break`, or `continue`. A control transfer from cleanup replaces the pending outcome. When cleanup completes normally, the pending outcome resumes. Nested cleanup runs from the innermost block outward before control reaches the enclosing loop or switch.

```js
function finish(state) {
  try {
    return 42;
  } finally {
    state.done = true;
  }
}
```

Run `node custom-test/language-exceptions/run.js` to exercise catches, rethrows, and worker exceptions. Run `node custom-test/language-finally/run.js` to build and run the cleanup probe.

Run `node custom-test/language-protected-loops/run.js` to exercise loop and switch transfers through nested cleanup. The probe prints `42` and exits with status `42`.
