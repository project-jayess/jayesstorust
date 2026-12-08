# Rechecking unresolved recursive results

Jayess can defer a recursive call while checking other paths for a
successful return type. Once a path establishes a shape, the compiler
rechecks the unresolved calls and their uses. Evidence can come from
another arm of a conditional return, including a call to a helper whose
result is narrowed by a guard.

```js
import { isArray } from "jayess:array";

function find(depth, input) {
  if (depth > 0) {
    const previous = find(depth - 1, input);
    return previous;
  }
  if (isArray(input)) { return input; }
  throw "expected scores";
}

function main() {
  const input = true ? [19, 23] : "missing";
  const scores = find(2, input);
  return scores[0] + scores[1];
}
```

The successful result of `find` is a fixed array. A typed catch can also
supply the successful result of an ordinary function or an async function
that directly awaits a recursive call. Recursive calls must preserve their
argument types, and the return shape must stabilize. A recursive call alone
cannot establish its own result type.

Run `node custom-test/recursive-result-replay/run.js` to compare the
transpile-only project with the native build. The probe prints `42` and
saves the executable under its `dist/` directory.
