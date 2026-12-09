# Completion types through cursor writes

The compiler tracks the possible completion shapes of a local cursor
as its binding changes. A `yield*` expression uses the shape evidence
available when it reads the cursor. When branches reassign the binding,
the expression can use the completion shapes from each continuing branch.

```js
import { next } from "jayess:iterator";

function* child(result) {
  yield 19;
  return result;
}

function* read(initial, replacement) {
  var cursor = initial;
  cursor = replacement;
  const result = yield* cursor;
  yield result?.total ?? 0;
}

function main() {
  const cursor = read(child(0), child({ total: 42 }));
  next(cursor);
  return next(cursor).value ?? 0;
}
```

A fixed record field or array index can also retain the completion
shapes of the cursor stored there. A write through a known alias
updates the evidence for the same slot. A call or suspension can allow
another alias to change the slot. Read the cursor into a `const` before
that boundary to keep the selected cursor and its completion shapes.

When a callable can reassign a captured binding, the compiler uses the
default completion types. Untracked storage has the same fallback.
Use [`completion(cursor, example)`](iterator-next.md) to read a structured
result through an opaque cursor.

Run `node custom-test/generator-cursor-flow/run.js` to compare transpile-only
and native-build output. The executable in `custom-test/generator-cursor-flow/dist/`
prints `42` after checking reassignment, alias writes, and async delegation.
