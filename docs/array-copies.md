# Copying arrays

`jayess:array` provides three helpers that return a fresh immutable sequence.
They accept fixed arrays, resizable arrays, and immutable sequences. The compiler
infers the result's element type from the input collections. The copy is shallow,
so contained objects and handles keep their identity.

| Helper | Result |
| --- | --- |
| `slice(items, start, end?)` | Items from the zero-based `start` through the position before `end`. Omit `end` to copy through the last item. |
| `concat(left, right)` | All items from `left` followed by all items from `right`. |
| `reverse(items)` | All items in reverse order. |

Slice bounds must be finite whole numbers. Bounds are clamped to the range from
zero through the collection length. A start at or after the end gives an empty
sequence. Each argument evaluates once in call order, then the helper reads the
source slots. Later writes to the source slots leave the copy's slots intact.

```js
import { concat, reverse, slice } from "jayess:array";

function main() {
  const items = concat(slice([0, 19, 23], 1), [0]);
  var total = 0;
  for (const item of reverse(items)) { total = total + item; }
  return total;
}
```

Run `node custom-test/array-copies/run.js` to compare transpile-only output
with the native build. The executable prints `42` and is saved under
`custom-test/array-copies/dist/`.
