# Shaped values from delegated generators

When the compiler knows the generator behind a delegated cursor,
`yield*` can resume with its supported completion shapes. Records,
arrays, and eligible handles retain their original identity. The value
is nullable because a delegate can finish without a retained result.

```js
function* child(score) {
  try {
    yield 19;
    return score;
  } finally {
    score.total = score.total + 23;
    yield 23;
  }
}

function* parent(score) {
  const cursor = child(score);
  const returned = yield* cursor;
  yield returned?.total ?? 0;
  return returned;
}
```

With `parent({ total: 19 })`, the cursor yields `19`, `23`, and
`42`. Its final value shares the original record. The last yield reads
the value after the child's cleanup has completed.

The compiler retains completion shapes through direct calls, immutable
aliases, statically selected callable values, branches, and delegated
returns. [Direct call parameters and unreassigned local bindings](generator-cursor-parameters.md)
can also retain the evidence. [Local reassignments and fixed slot aliases](generator-cursor-flow.md)
preserve it through known writes. An opaque cursor uses the
[default completion types](generator-delegated-values.md).
[Suspended source choices](generator-nested-completion.md) preserve
completion shapes across the selected branch's yields.
To read a supported shape from an opaque cursor, delegate to it and then
use [`completion(cursor, example)`](iterator-next.md).

Run `node custom-test/generator-shaped-delegation/run.js` to verify both
compiler modes, shared identity, cleanup, and reassignment of cursor
bindings. The native executable prints `42`.
