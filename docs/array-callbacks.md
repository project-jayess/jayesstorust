# Array callback helpers

Use these `jayess:array` helpers with fixed arrays, resizable arrays, or
immutable sequences. A callback can declare any prefix of `(value, index,
items)`. `reduce` puts the accumulator first. Indexes start at zero. An empty
fixed array supplies `null` as its inferred element type.

| Helper | Result |
| --- | --- |
| `map(items, callback)` | An immutable sequence of callback results. |
| `filter(items, predicate)` | An immutable sequence of items whose callback result is truthy. |
| `reduce(items, callback, initial)` | The final accumulator, or `initial` when empty. Each callback result must fit the accumulator type inferred from `initial`. |
| `find(items, predicate)` | The first matching item, or `null` on a miss. |
| `findIndex(items, predicate)` | The index of the first match, or `-1` on a miss. |
| `some(items, predicate)` | Whether any item matches. Returns `false` for empty input. |
| `every(items, predicate)` | Whether all items match. Returns `true` for empty input. |

The helpers evaluate arguments in order and take a shallow snapshot of the
slots before invoking the first callback. The `items` parameter refers to the
original collection. A callback can change that collection through the
parameter, and traversal continues over the saved slots. Values stored in
those slots keep their identity. Searches and boolean checks stop once they
have an answer. [Typed callback exceptions](callback-throws.md) propagate
to the caller with their original values.

```js
import { map, reduce } from "jayess:array";

function main() {
  const values = map([19, 22], (value, index) => value + index);
  return reduce(values, (total, value) => total + value, 0);
}
```

Run `node custom-test/array-callbacks/run.js` to build the probe and compare
both compiler modes. The executable prints `42` and is saved under
`custom-test/array-callbacks/dist/`.
