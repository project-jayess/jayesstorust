# Async function expressions and arrows

An anonymous `async function (...) { ... }` expression and an async arrow
both produce callable values. Calling one evaluates its arguments and
defaults and returns a typed task. The body starts when `await` or
`waitSync` consumes the task, using the same rules as a named async
function.

```js
import { waitSync } from "jayess:async";

function main() {
  const read = async function (amount = 19) { return amount; };
  const total = async amount => (await read(null)) + amount;
  return waitSync(total(23));
}
```

Both forms capture outer bindings like ordinary closures. The callable
keeps a captured binding alive even after its declaring scope exits. A
deferred body can observe changes to a captured value made before the task
is consumed. An `await` belongs to its nearest function body. Use an async
closure at that boundary, even when the surrounding function is already async.

Use `async value => expression` for a single parameter or
`async (value = 19) => { ... }` for a parameter list and block body. Keep
`async` and the following parameter or `function` on the same line. A
function expression uses the anonymous form. Use a named `async function`
declaration when the body needs to call itself by name.

Run `node custom-test/async-expressions/run.js` to compare both compiler
modes and build the native probe. It checks captures, defaults, awaited
assignments, a timer callback, and exception propagation. The executable
prints `42`, exits with status `42`, and is saved under the probe's `dist/`.
