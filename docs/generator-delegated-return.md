# Delegated generator returns

Use `return yield* source;` to yield every remaining item from an
iterable and then return its completion value. If the source is a
Jayess generator, the parent forwards its retained completion, including
the identity of supported shared values. Arrays, strings, sequences,
and Rust iterator handles supply `null` when they finish.

```js
function* child() {
  yield 19;
  return 42;
}

function* parent() {
  return yield* child();
}
```

Delegation starts on the next pull that reaches the statement. Enclosing
`finally` blocks run after the source finishes and can yield before the
parent reports completion. An explicit return from cleanup replaces the
pending completion under the normal generator return rules. The
delegated generator keeps its own readable completion value.

Run `node custom-test/generator-delegated-return/run.js` to compare
transpile-only output with the native build and run the executable.
The probe prints `42` and saves the executable in
`custom-test/generator-delegated-return/dist/`.
