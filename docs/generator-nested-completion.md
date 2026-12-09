# Completion shapes through suspended expressions

A generator can select a delegate after other operands yield. The
compiler carries the selected cursor's completion shapes through the
suspension, so a later `yield*` can resume with its structured result.
The source expression still runs in order, and a skipped branch leaves
its cursor untouched.

```js
function* child(score) {
  return score;
}

function* collect(prepare, score) {
  const source = prepare ? ((yield 19) ?? child(score)) : child(score);
  const result = yield* source;
  yield result?.total ?? 0;
}
```

With `collect(true, { total: 42 })`, the cursor yields `19`, then
delegates to the selected child and yields `42`. With `false`, the
first pull yields `42`. Both paths use the child's record completion.
[Delegated expressions](generator-delegated-values.md)

Run `node custom-test/generator-nested-completion/run.js` to verify
both compiler modes and run the native example. It checks multiple
suspensions, branch selection, and record identity, and prints `42`.
