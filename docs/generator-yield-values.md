# Direct yield expressions

A Jayess generator can use `yield value` as a declaration initializer,
as the right-hand side of an assignment, or as a return value.
Parentheses around the yield expression are optional.

```js
function* values() {
  const resumed = yield 19;
  if (resumed === null) {
    return (yield 23);
  }
}
```

The generator evaluates the yield operand and suspends. When iteration
resumes, the yield expression supplies `null`, and the declaration,
assignment, or return completes. In this example, the second pull
yields `23`, and the following pull completes the return. Enclosing
cleanup runs as usual and may yield before the iterator reports done.

Use a direct yield as the entire initializer, assignment value, return
value, or an [`if` or `switch` operand](generator-yield-controls.md).
A parenthesized yield can also [start a larger expression](generator-yield-operands.md).
It also covers the entire [loop condition](generator-yield-loop-tests.md).
In a counted `for` header, a [binding initializer or assignment](generator-yield-loop-headers.md)
can suspend as well. See [suspending assignments](generator-assignment-targets.md)
for evaluation order and examples with computed keys.
Use [`receive(yield item, example)`](generator-input.md) to read a typed
input from the next pull.
[Delegated expressions](generator-delegated-values.md) resume with the
delegate's retained completion.

Run `node custom-test/generator-yield-values/run.js` to compare
transpile-only and native-build output and run the executable. The probe
prints `42` and saves its executable under
`custom-test/generator-yield-values/dist/`.
