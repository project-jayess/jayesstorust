# Recursive return evidence across fixed layouts

When each return path has a field that depends on an unresolved
recursive call, Jayess can combine the known fields into a provisional
shape. The returned records or fixed arrays must have matching layouts,
including nested fields. Any field whose type is known on multiple paths
must have the same type on each path.

```js
function build(depth, takeScore, base) {
  const read = () => depth === 0
    ? { score: base, label: "base" }
    : build(depth - 1, !takeScore, base);
  const previous = read();
  if (takeScore) {
    return { score: base + 1, label: previous.label };
  }
  return { score: previous.score, label: "ready" };
}

function main() {
  const result = build(2, true, 41);
  return result.score;
}
```

The first return supplies the numeric type of `score`. The second
supplies the string type of `label`. The compiler uses both types to
check the recursive call and confirm the final return shape. An
independently typed return path takes precedence for its own layout.
See [nullable recursive evidence](recursive-nullable-evidence.md) for
combining partial layouts alongside other return alternatives.

Run `node custom-test/recursive-complementary-evidence/run.js` to compare
the Rust from both compiler modes. The native probe exercises nested
records and fixed arrays. Its executable in `dist/` prints `42` and
exits with status `42`.
