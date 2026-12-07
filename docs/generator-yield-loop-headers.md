# Suspended counted loop initializers and updates

A counted `for` in a Jayess generator can use a direct yield as the
whole value of a declaration initializer or assignment in
the loop header.
A parenthesized yield can also [start a larger header expression](generator-yield-operands.md).

```js
function* items() {
  var rounds = 0;
  for (var item = yield "start"; rounds < 2; item = yield "update") {
    if (item === null) yield rounds;
    rounds++;
  }
}
```

The initializer yields `"start"` once. After resumption it initializes
`item` to `null` and evaluates the first condition. Each update yields
`"update"`, then assigns `null` on resumption before the next condition.
The example yields `"start"`, `0`, `"update"`, `1`, and `"update"`.

A variable declared in the initializer is scoped to the loop. The
variable cannot be read from its own yield operand before initialization.
Normal body completion and `continue` reach the update after pending
cleanup, and `break` exits before the update.
[Member assignments](generator-assignment-targets.md) can suspend in
the subscript and in the assigned value.

Run `node custom-test/generator-yield-loop-headers/run.js` to compare
transpile-only output with the native build, then run the executable.
It prints `42` after checking initializer scope, repeated updates,
and the order of labeled transfers and yielding cleanup.
