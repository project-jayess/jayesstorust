# Joining and sorting arrays

`join(items, separator?)` formats strings, numbers, booleans, and `null`
using the same scalar conversion as template interpolation. The default
separator is a comma. Joining an empty collection produces `""`.

`sort(items)` returns a fresh immutable sequence in lexical order by the
same scalar text. `sort(items, compare)` also accepts items such as records.
The comparator receives two items and returns a number. A negative result
puts the left item first, a positive result puts the right item first, and
zero or `NaN` represents a tie. Use a consistent ordering. Tied items keep
their input order.

Both helpers accept fixed arrays, resizable arrays, and immutable sequences.
They take a shallow snapshot after evaluating their arguments. Sorted
items keep their identity, and comparator writes to the source leave the
snapshot's slots intact.
[Typed comparator exceptions](callback-throws.md) propagate to the caller.

```js
import { join, sort } from "jayess:array";

function main() {
  const ordered = sort([23, 19], (left, right) => left - right);
  return join(ordered, " / ") === "19 / 23" ? 42 : 1;
}
```

Run `node custom-test/array-ordering/run.js` to compare both compilation
modes and run the native probe. The executable prints `42` and is saved
under `custom-test/array-ordering/dist/`.
