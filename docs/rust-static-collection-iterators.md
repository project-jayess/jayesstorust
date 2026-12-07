# Rust iterators over static collections

Jayess can import Rust iterators that borrow a collection for `'static`.
Map `Iter` yields a fixed Jayess array containing the key and value.
`Keys` and `Values` yield the corresponding entry component. Shared
`Iter` views over supported sets, heaps, lists, and deques yield a single
item per pull. [Rust map iterator](https://doc.rust-lang.org/std/collections/btree_map/struct.Iter.html) · [Rust deque iterator](https://doc.rust-lang.org/std/collections/vec_deque/struct.Iter.html)

The compiler copies each borrowed item into a Jayess value when it is
pulled. This also works when the map's key type is already a reference,
such as `&'static str`. Checked conversions still apply to each item.
The iterator preserves Rust traversal order and shares its cursor across
aliases, `next`, and `for...of`.

This example uses the probe's `entries()` export, which returns a `Take`
adapter over a static `BTreeMap` iterator.

```js
import { entries } from "rust:static-iterators";

function main() {
  var total = 0;
  for (const [key, score] of entries()) {
    total = total + (score ?? 0);
  }
  return total;
}
```

Run `node custom-test/rust-static-collection-iterators/run.js` to compare
the Rust from both compiler modes. The native probe exercises entry,
key, and value views, adapter composition, and a conversion error on a
later pull. Its executable in `dist/` prints `42` and exits with status `42`.
