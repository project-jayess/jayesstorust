# Flattening Rust iterators

Jayess can import concrete `std::iter::Flatten<I>` and
`std::iter::FlatMap<I, U, F>` returns. `Flatten` gets the row type from
`I::Item`. For `FlatMap`, `F` must be a supported Rust function pointer whose
argument matches the source item and whose return type matches `U`. Jayess
uses the row's `IntoIterator::Item` as the resulting item type.
[Rust `Flatten`](https://doc.rust-lang.org/std/iter/struct.Flatten.html) ·
[Rust `FlatMap`](https://doc.rust-lang.org/std/iter/struct.FlatMap.html)

Rows can be supported Rust iterators, `Vec<T>`, `[T; N]`, or `Option<T>`.
Shared `'static` references to vectors, arrays, slices, and options also
work. The bridge converts each yielded item as Jayess pulls it. The source
and rows must be safe to retain after the Rust call returns. This applies
even if a function pointer produces owned items from borrowed input.

For example, a Rust dependency can flatten a vector of rows lazily.

```rust
pub fn flattened() -> std::iter::Flatten<std::vec::IntoIter<Vec<i16>>> {
    vec![vec![19], vec![], vec![23]].into_iter().flatten()
}
```

A Jayess program can import the function once the crate is configured as a
Cargo dependency named `flatten-iterators`.

```javascript
import { flattened } from "rust:flatten-iterators";

function main() {
  var total = 0;
  for (const value of flattened()) {
    total = total + value;
  }
  return total;
}
```

Run `node custom-test/rust-flatten-iterators/run.js` to verify transpile-only
and native compilation. The probe checks lazy callback evaluation and a
shared cursor, then prints `42` and copies the executable to the probe's
`dist/` directory.
