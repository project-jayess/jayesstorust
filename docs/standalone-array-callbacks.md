# Standalone array callbacks

`jayess:array` provides `map`, `filter`, `reduce`, `find`, `findIndex`, `some`,
`every`, and `snapshot` in the standalone compiler. Each accepts fixed arrays,
resizable arrays, or immutable sequences. `map`, `filter`, and `snapshot`
return immutable sequences.

```js
import { map, reduce, snapshot } from "jayess:array";

function main() {
  const items = snapshot([19, 22]);
  const numbers = map(items, (item, index) => item + index);
  return reduce(numbers, (sum, item) => sum + item, 0);
}
```

Traversal copies the input slots before the first callback. A callback receives
the item, its zero-based index, and the original collection to the extent its
parameters accept them. `reduce` passes the accumulator before those arguments
and requires each return to match the initial accumulator's value kind. The
search and predicate operations stop when their result is determined. A failed
search returns `null` through `find` and `-1` through `findIndex`.

Run `node custom-test/standalone-array-callbacks/run.js` to compare generated
Rust and run the native executable. It prints `42`.
