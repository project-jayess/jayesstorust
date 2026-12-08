# Local callables in recursive return inference

During recursive return inference, a local anonymous function or arrow
can supply a fixed record or array result. The compiler uses the
callable's inferred parameters and return paths. Calls through aliases
use the same signature. An optional call through a nullable callable
contributes a nullable result.

```js
function read(record) { return record?.score ?? 39; }

function build(depth) {
  const wrap = (score = 0) => ({ score: score + 1 });
  const step = depth > 0 ? wrap : null;
  return step?.(read(build(depth - 1)));
}

function main() {
  const result = build(3);
  return result?.score ?? 0;
}
```

`wrap` supplies the record shape used to check the call to `build`. The
optional call at depth zero skips its argument and returns null. The
native program exits with status `42`.

A typed callable can also supply return evidence when a fixed argument
has unresolved slots. For example, in
`step({ row: [read(build(depth - 1)), 1], label: "ready" })`, the first
slot can stay unresolved while the compiler compares the rest of the
record with the callable's parameter type. Names, field order, lengths,
and known slot types must match. The full checker then validates every
argument and requires the recursive return type to agree with the
provisional type.

Run `node custom-test/recursive-local-callables/run.js` to compare both
compiler modes and build the native probe. The executable in `dist/`
prints `42` and exits with status `42`.
