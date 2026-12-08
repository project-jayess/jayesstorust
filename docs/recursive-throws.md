# Typed throws in recursive calls

A recursive call can propagate typed exceptions from its base cases or
from other functions in the cycle. Catches use the inferred payload
types, including the rejection types of recursive async calls they await.
Shared payloads keep their identity on the same thread.

```js
import { isArray } from "jayess:array";

function read(depth, scores) {
  if (depth === 0) { throw scores; }
  try { return read(depth - 1, scores); }
  catch (reason) {
    if (isArray(reason)) { return reason[0] + reason[1]; }
    return 0;
  }
}

function main() { return read(2, [19, 23]); }
```

The compiler rechecks the cycle when a recursive call exposes a
different throw or rejection type. The compiler allows eight rechecks
for signature changes other than scalar widening in fixed result shapes.
Wrapping a caught payload in a new array at each call can produce an
ever-growing shape and is diagnosed. Successful return types follow the
[recursive return rules](recursive-returns.md).

Run `node custom-test/recursive-throws/run.js` to compare the
transpile-only project with the native build. The probe tests direct and
mutual recursion, including awaited task rejections. It prints `42` and
saves the executable under the probe’s `dist/` directory.
