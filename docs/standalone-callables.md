# Standalone callable values

Pass named functions and arrows as values. They can be
stored in records and arrays, returned from functions, or called through an
import alias. Arrows can retain local bindings after their enclosing function
returns. Closures that capture the same mutable binding read and update its
shared value.

```js
function total(base = 0, ...amounts) {
  var result = base;
  for (const amount of amounts) { result = result + amount; }
  return result;
}

function incrementBy(amount) {
  const offset = amount;
  return (value) => value + offset;
}

function main() {
  const addTwo = incrementBy(2);
  const handler = { total };
  return handler.total(...[addTwo(10), 20], 10);
}
```

Use a block body when the arrow needs statements or an explicit return.

```js
function counter(start) {
  var value = start;
  return () => {
    value = value + 1;
    return value;
  };
}

const next = counter(40);
next();
const answer = next();
```

Mutable locals acquire shared storage when first captured. Captured
storage stays alive while a closure needs it. Assignments that would
create a reference cycle raise a runtime error.

Argument spread takes fixed arrays. Arguments run left to right, and each
spread copies its slots before the next expression runs. A rest parameter
receives a fresh fixed array. An optional call such as `callback?.(argument())`
skips its arguments when the callee is `null`.

The compiler checks direct arity when the argument count is known. Calls
through values and spreads of unknown width check arity at runtime.

Run `node custom-test/standalone-callables/run.js` for argument behavior or
`node custom-test/standalone-closures/run.js` for shared captures and control
flow. Both compare source-only output with a native build and print `42`.
