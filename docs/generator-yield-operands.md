# Resuming expressions that start with a yield

A generator can use a parenthesized yield as the first evaluated operand
of a larger expression. In `scores`, the loop source and return each
suspend once.

```js
function* scores() {
  for (const score of ((yield "start") ?? [19, 23])) {
    yield score;
  }
  return (yield "finish") ?? 42;
}
```

The first pull yields `"start"`. The next pull resumes that expression with
`null`, evaluates the fallback array, and begins the loop. After yielding
both scores and `"finish"`, the generator completes with `42`.

Supported positions include unary operands, binary left operands,
conditional tests, and optional-chain receivers. These expressions work
in generator initializers, assignments, and returns, and in
branch tests, switch discriminants, loop tests, counted loop headers,
and `for…in` and `for…of` sources. A loop test yields on each evaluation.
In a counted loop, any suspended update finishes before the next test.
The first evaluated part of a [literal](generator-yield-literals.md)
can suspend as well.

[Later eager operands and template interpolations](generator-saved-operands.md)
can suspend after saving the values already evaluated. [Lazy expressions](generator-lazy-operands.md)
suspend only on the selected path.
[Delegated operands](generator-delegated-values.md) resume after the
delegate finishes.

Run `node custom-test/generator-yield-operands/run.js` to verify both
compiler modes and build the executable. The probe prints `42`, exits with
status `42`, and saves the executable in the probe's `dist/` directory.
