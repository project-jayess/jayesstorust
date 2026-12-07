# Suspended generator branches and switches

In a generator, the condition of an `if` or `else if`, or the
discriminant of a `switch`, can be a direct `yield` expression. The
generator evaluates the operand when it reaches that control statement.
It suspends before selecting a branch or arm.

```js
function* values() {
  if (yield 19) {
    return 0;
  }
  switch (yield 23) {
    case null: return 42;
    default: return 0;
  }
}
```

The first two pulls yield `19` and `23`. A direct yield resumes with
`null`, so the first condition takes its false path, and the switch
selects `case null`. The following pull finishes the generator with
completion value `42`. An `else if` operand runs only if the preceding
conditions did not select a branch.

Parentheses around the direct yield are optional. A parenthesized yield
can also [start a larger expression](generator-yield-operands.md), as in
`if ((yield 19) === null)`.

[Case labels can suspend too](generator-yield-case-labels.md), after the
`switch` has saved its discriminant.

Run `node custom-test/generator-yield-controls/run.js` to compare both
compiler modes and run the executable. The probe prints `42` after
checking lazy branch selection, labeled breaks, and suspending cleanup.
