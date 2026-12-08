# Callable results as recursive type evidence

A call through a typed callable binding can seed a recursive result
when the callable's return type is known and an argument depends on the
recursive result. An optional call through a nullable binding contributes
the nullable form of the callable's return type.

```js
function increment(value) { return value + 1; }
function read(record) { return record?.score ?? 39; }

function build(depth) {
  const step = depth > 0 ? increment : null;
  return { score: step?.(read(build(depth - 1))) };
}
```

The compiler knows that `step` returns a number when present, so it can
use a nullable number as provisional evidence for `score`. It then
rechecks the call and its argument using the inferred record shape.
Arity, argument compatibility, and the stable return shape still have
to pass the normal type checks. Calls with spread arguments must have
an inferable fixed-array shape before they can supply this evidence.

[Local callables and partially known arguments](recursive-local-callables.md)
can supply the same evidence for fixed aggregate shapes.

The optional call skips its arguments when `step` is null, so
`build(0)` returns a null score and `build(3)` returns a score of `42`.

Run `node custom-test/recursive-callable-evidence/run.js` to check
direct and optional calls in both compiler modes. The native executable
prints `42`.
