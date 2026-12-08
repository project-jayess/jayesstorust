# Recursive inference through imported callables

A callable exported as a Jayess value has an inferred parameter and
return signature. Calling it through a named or namespace import can
use that signature as evidence while an argument still depends on an
unresolved recursive call.

```js
// steps.js
export var advance = (value) => ({ score: value + 1 });
```

```js
// main.js
import * as steps from "./steps.js";

function build(depth) {
  const previous = depth > 0 ? build(depth - 1) : null;
  return steps.advance(previous?.score ?? 39);
}

function main() {
  const result = build(2);
  return result.score;
}
```

The return signature of `steps.advance` gives `build` a provisional
record shape. The checker then validates the recursive call and its
arguments using that shape. At runtime the call reads the current
exported value. A local binding that shadows the namespace uses its own
callable signature and value.

Run `node custom-test/recursive-imported-callables/run.js` to compare
transpile-only and native output. The executable in `dist/` checks both
import styles, exported binding updates, and shadowing, then prints `42`.
