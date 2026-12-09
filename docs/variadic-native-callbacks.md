# Variadic values as native callbacks

Array sort comparators, iterator helpers, and timer callbacks accept an
existing variadic callable when their argument list matches its inferred
signature. Each invocation adapts the fixed argument list into the callable's
fixed parameters and a fresh rest array. The original value can still be
called with other compatible argument counts.

```js
import { join, sort } from "jayess:array";

function main() {
  const compare = (...values) => values[0] - values[1];
  const ordered = sort([23, 19], compare);
  return join(ordered, ",") === "19,23" ? 42 : 1;
}
```

The API must supply the callable's minimum argument count. Its positional
arguments must match the callable's parameter and rest element types.
A required read at a finite computed index contributes the largest possible
index to that minimum. A nullish fallback lets the read remain optional.

Run `node custom-test/variadic-native-callbacks/run.js` to verify the adapter
with sorting, iterator reduction, and timer argument snapshots. The executable
in `custom-test/variadic-native-callbacks/dist/` prints `42`.
