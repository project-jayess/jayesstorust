# Searching arrays

Use `indexOf(items, value)` from `jayess:array` to find the first matching
zero-based index. It returns `-1` on a miss. Use `includes(items, value)`
for a boolean result. Both accept fixed arrays, resizable arrays, and
immutable sequences.

The helpers use Jayess equality. A number differs from a string of digits,
and shared objects match by identity. The source and search value each
evaluate once, in argument order, before the search reads any items.

```js
import { includes, indexOf } from "jayess:array";

function main() {
  const items = ["42", 42, 42];
  if (indexOf(items, 42) === 1 && !includes(items, false)) { return 42; }
  return 1;
}
```

Run `node custom-test/array-search/run.js` to build the probe and compare
both generation modes. The executable prints `42` and is saved under
`custom-test/array-search/dist/`.
