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

## Suspending the source expression

The expression after `yield*` can suspend while it selects or constructs
the iterable. Earlier operands stay saved across these yields. The
generator resumes the expression and then starts pulling the source.

```js
function select(first, second, source) { return source; }

function* parent(source, includeSecond) {
    return yield* select((yield 10), includeSecond ? (yield 20) : null, source);
}
```

The first pull yields `10`. If `includeSecond` is true, the next pull
yields `20`. Delegation then yields the items from `source` and forwards
its completion.

Run `node custom-test/generator-delegation-operands/run.js` to check
suspended operands, skipped branches, and cleanup. Its native executable
prints `42`.

## Conditional return arms

A conditional generator return can delegate in either arm. The condition
can suspend. Once it resolves, only the selected arm runs, including any
yields in that arm's source expression. Nested conditional return arms
follow the same rule.

```js
function* choose(source, useSource) {
  try {
    return ((yield 1) ?? useSource) ? yield* source : 42;
  } finally {
    yield 23;
  }
}
```

The first pull yields `1`. If `useSource` is true on resume, the generator
yields the remaining items from `source` and forwards its completion.
Otherwise it returns `42`. In either arm, the caller can read the completion
after the `finally` block yields `23` and finishes. An iterable without
a generator completion supplies `null` as usual.

Use [delegated expressions](generator-delegated-values.md) to consume
completion values within a larger expression. Run
`node custom-test/generator-delegated-choice/run.js` to verify conditional
delegation, yielding cleanup, and completion identity in both modes.
The probe prints `42` and saves its executable in
`custom-test/generator-delegated-choice/dist/`.
