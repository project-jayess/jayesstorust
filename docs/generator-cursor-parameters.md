# Completion types through cursor parameters

A direct call with a known cursor carries its completion types into the
callee. A `yield*` expression can use those types through an unreassigned
parameter or local binding. Calls with the same yielded item type can
specialize separately when their cursors return different shapes.

```js
function* child(score) {
  yield 19;
  return score;
}

function* takeScore(input) {
  var cursor = input;
  const result = yield* cursor;
  yield result?.total ?? 0;
}
```

`takeScore(child({ total: 42 }))` yields `19` and then `42`.
The local cursor retains the record completion type because its binding
keeps the value passed by the caller.

[Known reassignments and fixed slot aliases](generator-cursor-flow.md)
carry completion shapes through local writes. Opaque cursor storage
and recursive calls that change completion evidence use the default
completion types. Use a shape example when reading a structured result
from an opaque cursor.
[Inferred completion shapes](generator-shaped-delegation.md) ·
[Completion reads](iterator-next.md)

Run `node custom-test/generator-cursor-parameters/run.js` to verify both
compiler modes and run the executable. It checks distinct record shapes,
a reassigned parameter, and recursive calls. The probe prints `42`.
