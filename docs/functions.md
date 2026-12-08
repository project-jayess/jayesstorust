# Function parameters and specialization

The compiler resolves direct calls to top-level Jayess functions, including imported ones. It emits a Rust specialization for each distinct argument shape and reuses it for calls of that shape. A function can therefore receive a string at one call site and a number or object at another.

```js
function total({ count }, bonus = count, ...extras) {
  const [extra = 0] = extras;
  return count + bonus + extra;
}

function main() {
  return total({ count: 20 }, null, 2);
}
```

Omitted arguments supply `null`. A parameter default runs only when its argument is `null`. A final rest parameter receives a fresh array of the remaining arguments. Extra arguments are evaluated even when the callee has no rest parameter. Parameters and patterns bind in source order, so a default can reference an earlier parameter.

A direct function specialization can return different value types on different paths. A bare `return;` and falling through the end return `null`. The compiler retains the type of the selected value for equality, truthiness, and later calls. Recursive calls require the same argument shape. Direct self-returns infer their result from other return paths regardless of source order, including branches of a returned conditional such as `return depth > 0 ? resolve(depth - 1) : "ready";`. When an expression uses the recursive result before returning it, its type must match the provisional type established during analysis.

## Callable values

A typed API supplies argument types to inline closures and named callbacks passed directly. The compiler checks computed keys, destructuring defaults, array or object rest bindings, and rest parameters against those types. Trailing defaulted parameters may be omitted. For example, `thread.spawn(worker, args)` supplies types from the fixed `args` array, and `window.dispatchEvents` supplies a normalized event record.

Anonymous functions and arrows capture surrounding bindings. Arrows with expression bodies return the expression's value. Callable values infer their result from the body, including mixed and nullable results. A top-level function can also be used as a value, including through a named import. Repeated references to the same named function share identity. Native crate calls and shared-library exports retain explicit numeric signatures. [Native interop](native-interop.md)

Without an expected signature, an identifier parameter has type `number`. Array and object patterns define a fixed argument shape, including nested patterns and literal object keys. Array holes before the final binding occupy numeric slots. Fixed-arity callables require the declared argument count and shapes. A callable with a final rest identifier can use a [variadic signature](variadic-callables.md).

```js
const add = ({ position: [x, y] }) => x + y;
const result = add({ position: [20, 22] });
```

Run `node custom-test/callable-context-patterns/run.js` to verify these patterns in native worker callbacks.
