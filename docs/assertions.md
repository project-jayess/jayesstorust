# Assertions

Import `jayess:assert` to check expectations in a native Jayess program. Each function accepts an optional string message as its final argument. Omitting it or passing `null` uses the default message.

| Function | Behavior |
| --- | --- |
| `ok(value, message?)` | Requires a truthy Jayess value. |
| `equal(left, right, message?)` | Requires equality under Jayess `===`, including identity for shared handles. |
| `notEqual(left, right, message?)` | Requires inequality under Jayess `!==`. |
| `fail(message?)` | Throws a Jayess string exception. |
| `throws(callback, message?)` | Calls a zero-argument function and returns its thrown string. If the function returns normally, the assertion throws. Native Rust panics continue unwinding. |

Failed assertions throw catchable Jayess strings. Successful `ok`, `equal`, and `notEqual` calls return `null`. The module works in transpile-only and native builds and uses the existing exception handling.

Run `node custom-test/assertions/run.js` to build and run the native probe. It prints `42` and exits with status `42`.

Run `node custom-test/assertions/run-standalone.js` to build the same probe
through the standalone compiler.
