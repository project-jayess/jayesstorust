# Recursive return evidence from destructuring keys and defaults

A computed key or default expression in a destructuring pattern can
depend on a recursive result whose type is still being inferred. Jayess
can defer that field's projection and use the types of known siblings
to infer the return shape. A field that a computed key might select
remains potentially absent in the object rest binding.

```js
function decorate(next) {
  const prior = next();
  const { base = prior.score, [prior.key]: bonus = 0, label } =
    { step: 1, label: 2 };
  return { score: base + bonus, key: "step", label };
}

function build(depth, seed) {
  const next = () => depth === 0
    ? { score: seed, key: "step", label: 2 }
    : build(depth - 1, seed);
  return decorate(next);
}

function main() {
  const result = build(2, 39);
  return result.score;
}
```

Here `prior` is initially unresolved. The known `label`, the string key
in the returned record, and the numeric addition provide the provisional
shape. Once `prior` has that type, the final check verifies the key and
result of the default before generating Rust.

Run `node custom-test/recursive-pattern-keys/run.js` to compare the Rust
from both compiler modes. The native executable in `dist/` also checks
object rest, prints `42`, and exits with status `42`.
