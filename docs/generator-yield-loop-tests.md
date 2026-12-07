# Suspended generator loop tests

In a generator, a direct yield can supply the entire condition of a
`while`, `do...while`, or counted `for` loop. The generator evaluates and
yields the operand when the loop would test its condition. A direct yield
resumes with `null`, so the resumed condition is false and the loop exits.
When a yield [starts a larger test expression](generator-yield-operands.md),
the loop uses the result of that expression after resumption.
A [later eager operand](generator-saved-operands.md) can also suspend in a
test. Each evaluation saves the operands it computes before the yield.

```js
function* steps() {
  do {
    yield 19;
  } while (yield 23);
  return 42;
}
```

The first pull yields `19`, the second yields `23`, and the third
finishes the generator with completion value `42`.

A pre-test loop with a direct yield in its test suspends before entering
the body. A counted `for` runs its initializer before this suspension.
The false result skips both the body and the update.

A post-test loop runs its body first. Both normal completion and
`continue` reach the test after any pending cleanup. A `break` targeting
the loop skips the test.

Run `node custom-test/generator-yield-loop-tests/run.js` to verify
transpile-only output and run the native executable. It prints `42` after
checking all three loop forms, labeled transfers, and yielding cleanup.
