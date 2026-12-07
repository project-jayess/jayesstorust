# Rust iterator adapters with function pointers

Jayess can import concrete Rust iterator adapters whose callback is a
plain Rust `fn` pointer. The compiler checks the callback parameter
against the source iterator's item type and derives the outer iterator's
item type from the adapter. [Rust `Map`](https://doc.rust-lang.org/std/iter/struct.Map.html) · [Rust `Filter`](https://doc.rust-lang.org/std/iter/struct.Filter.html) · [Rust `FilterMap`](https://doc.rust-lang.org/std/iter/struct.FilterMap.html)

| Adapter | Callback signature for source item `T` | Imported item |
| --- | --- | --- |
| `Map` | `fn(T) -> U` | `U` |
| `FilterMap`, `MapWhile` | `fn(T) -> Option<U>` | `U` |
| `Filter`, `TakeWhile`, `SkipWhile` | `fn(&T) -> bool` | `T` |
| `Inspect` | `fn(&T)` | `T` |

[`FlatMap`](rust-flatten-iterators.md) uses the same callback checks and
yields items from the returned rows.

Adapters can nest and appear inside Rust type aliases. The Rust callback
runs as the iterator advances, and Jayess converts only the items the
outer adapter yields. For example, `FilterMap` with a callback returning
`Option<Option<i16>>` skips an outer `None` and yields a Jayess `null`
for `Some(None)`.

```js
import { rows } from "rust:iterator-callbacks";

function main() {
  var total = 0;
  for (const [text, score] of rows()) {
    total = total + score;
  }
  return total;
}
```

Run `node custom-test/rust-iterator-callbacks/run.js` to compare both
compiler modes. The executable in `dist/` verifies lazy callbacks,
shared cursor behavior, and nullable items. It prints `42` and exits
with status `42`.
