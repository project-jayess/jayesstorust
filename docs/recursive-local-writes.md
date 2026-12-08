# Mutable locals in recursive return inference

An assignment to a mutable local can use a scalar from a recursive result.
The compiler rechecks the assignment against the provisional return shape
and includes the assigned type alongside the local's initializer type.
It uses the same evidence for individual bindings in destructured declarations
and assignments.

```js
function tally(depth) {
  var { status, detail } = { status: false, detail: "base" };
  if (depth > 0) {
    ({ score: status, status: detail } = previousTally(depth));
  }
  return { status, detail, score: 42 };
}

function previousTally(depth) {
  return tally(depth - 1);
}
```

At depth zero, `detail` is the string `"base"`. At depth one it is `false`,
and at depth two it is `42`. The compiler propagates those scalar alternatives
through the fixed record layout until the result shape stabilizes. The helper
can forward the complete provisional shape to the assignments. The final check
verifies the field reads and assignments using that shape.

Run `node custom-test/recursive-local-writes/run.js` to compare both compiler
modes and run the native program. It prints `42` and saves the executable in
`custom-test/recursive-local-writes/dist/`.
