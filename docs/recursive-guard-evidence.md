# Null guards in recursive return inference

While replaying recursive calls to infer a result, Jayess can use a
helper's null guards to read fields on a nullable argument. The inferred
result includes the helper's fallback and the guarded field type.

```js
function head(previous) {
  if (previous === null) { return "seed"; }
  return previous.tail;
}

function build(depth) {
  if (depth === 0) { return null; }
  const previous = build(depth - 1);
  return { head: head(previous), tail: 42 };
}

function main() {
  const result = build(2);
  if (result === null || result.head !== 42) { return 1; }
  return result.tail;
}
```

When `previous` is present, the helper contributes the numeric `tail`
type. The base path contributes the string `"seed"`. The compiler also
uses null tests inside short-circuit conditions. A guard applies in its
branch or ternary arm, and after an early exit when only the other branch
can reach the next statement. During inference, the binding must be local
to the function under analysis and have no possible writes there.

Run `node custom-test/recursive-guard-evidence/run.js` to compare
transpile-only and native output. The executable in `dist/` checks
the fallback, the guarded field, and a disabled short-circuit branch,
then prints `42`.
