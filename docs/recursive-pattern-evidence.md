# Recursive return evidence from nested destructuring

During recursive return inference, a field can depend on a call whose
return type is still being inferred. Jayess leaves that nested pattern
unresolved during the evidence pass and continues with its siblings.
Known bindings can still provide return evidence or supply defaults for
later fields.

[Computed keys and defaults](recursive-pattern-keys.md) can also be
deferred when they depend on the unresolved type.

```js
function decorate({ prefix, steps: [{ score }, { label = prefix }] }) {
  return { score: score + 1, label };
}

function build(depth, base, prefix) {
  const next = () => depth === 0
    ? { score: base, label: prefix }
    : build(depth - 1, base, prefix);
  return decorate({ prefix, steps: [next(), {}] });
}

function main() {
  const result = build(2, 39, "ready");
  return result.score;
}
```

The type of `next()` is initially unresolved. The known `prefix` still
types `label` through its default, and the addition supplies the type of
the returned `score`. Together these fields provide the provisional
record shape. The final check uses that shape to resolve `next()` and
check every projection, including the nested `score` binding.

Run `node custom-test/recursive-pattern-evidence/run.js` to compare the
Rust from both compiler modes. The native executable in `dist/` prints
`42` and exits with status `42`.
