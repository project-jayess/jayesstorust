# Conditional fields in recursive return inference

A conditional inside a recursively returned record or array can supply
field types from both branches. When the branches have the same fixed
layout, inference preserves a known field type while the corresponding
field in the other branch depends on the recursive call. This also works
when the conditional is assigned to a local before it is returned.

```js
function build(depth, takeScore, base) {
  const read = () => depth === 0
    ? { row: { score: base, label: "base" } }
    : build(depth - 1, !takeScore, base);
  const { row: { score, label } } = read();
  const row = takeScore
    ? { score: base + 1, label }
    : { score, label: "ready" };
  return { row };
}

function main() {
  const { row: { score } } = build(2, true, 41);
  return score;
}
```

The first `row` branch supplies the number type and the second supplies
the string type. The compiler uses those types to check the recursive
call, then checks the completed branches under the usual conditional
typing rules. Conflicting known types and incompatible layouts cannot
be merged as provisional evidence.

Run `node custom-test/recursive-conditional-evidence/run.js` to compare
transpile-only and native output and build the runnable probe. Its
executable prints `42` and is copied into the probe's `dist/` directory.
