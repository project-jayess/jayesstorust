# Recursive return evidence from aggregate fields

A helper can provide a provisional return shape from a known field even
when another field of the same object or array still depends on the
recursive call. The compiler retains each known field in its original
position, so the helper can use ordinary member reads or destructuring.
In a [nested destructuring pattern](recursive-pattern-evidence.md), known
sibling bindings can still provide evidence during that pass.

In this example, `seed` supplies the return shape while the type of
`next` is still being inferred. The recursive path then uses that same
shape to check the callback and its result.

```js
function step({ seed, next }, remaining) {
  if (remaining === 0) { return seed; }
  const previous = next();
  return { score: previous.score + 1 };
}

function build(remaining) {
  return step({ seed: { score: 39 }, next: () => build(remaining - 1) }, remaining);
}

function main() {
  const result = build(3);
  return result.score;
}
```

Unresolved fields remain unknown during this pass. A recursive group still
needs independently inferable evidence and a stable final result type.
[Recursive return inference](recursive-returns.md)

Run `node custom-test/recursive-aggregate-evidence/run.js` to verify the
generated Rust in both modes and build the executable. The probe prints
`42` and exits with status `42`.
