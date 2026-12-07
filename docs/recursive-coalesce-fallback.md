# Coalescing fallbacks in recursive results

During recursive return inference, a known fallback on the right of
`??` can supply a provisional result type while the left operand
depends on an unresolved recursive call.

```js
function increment(value) { return value + 1; }
function readScore(record) { return record.score; }

function build(depth) {
  const step = depth > 0 ? increment : null;
  return { score: step?.(readScore(build(depth - 1))) ?? 39 };
}
```

The compiler uses `39` to infer that `score` is provisionally a number.
It then rechecks the recursive call and the callback argument with that
record shape. The result must still stabilize and pass the regular type
checks. A string fallback in this example would fail because
`increment` requires a number.

At runtime the optional call skips its arguments when `step` is null.
This lets the fallback terminate the recursion at depth zero.

Run `node custom-test/recursive-coalesce-fallback/run.js` to compare
transpile-only and native-build output and run the executable.
`build(3)` produces a score of `42`.
