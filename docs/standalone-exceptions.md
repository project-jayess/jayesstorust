# Standalone exceptions and cleanup

Use `try` with a binding or binding-free `catch` to recover from Jayess
exceptions. A handler receives the original value, including values thrown
by a called function and errors from standalone runtime operations. Shared
arrays and records retain their identity.

```js
function fail(items) { throw items; }

function main() {
  const numbers = [0, 0];
  try {
    fail(numbers);
  } catch (items) {
    items[0] = 19;
  } finally {
    numbers[1] = 23;
  }
  return numbers[0] + numbers[1];
}
```

`finally` runs after normal completion, a return, an exception, or a loop
transfer. If cleanup returns, throws, breaks, or continues, that outcome
replaces the pending one. Native Rust panics continue unwinding through
Jayess handlers.

Run `node custom-test/standalone-exceptions/run.js` to compare Rust across
both build modes and run the probe. It checks shared payload identity, nested
loop cleanup, and a return that replaces a pending throw, then prints `42`.
