# Rust maps with typed keys

Jayess converts a Rust `BTreeMap<K, V>` or `HashMap<K, V>` with a
supported non-text key into an immutable sequence of `[key, value]`
rows. Numeric, boolean, and fixed composite keys use their usual Rust
interop types. Each row retains the key's shape. Text keys recognized
by the dictionary bridge still use mutable dictionaries.
[String-keyed dictionaries](rust-dictionaries.md)

```rust
use std::collections::BTreeMap;

pub fn scores(rows: BTreeMap<i16, i16>) -> BTreeMap<i16, i16> {
    rows
}
```

```js
import { scores } from "rust:map-probe";

function main() {
  var total = 0;
  for (const [key, score] of scores([[2, 23], [1, 19]])) {
    total = total + score;
  }
  return total;
}
```

Arguments can pass fixed arrays of rows or compatible immutable
sequences. Rust constructs the map in input order, so the last row
for an equal key supplies its value. Returned rows use ascending Rust
key order, including for hash maps. The compiler requires a supported
ordered key type and applies the ordinary element conversions,
including range checks and copies of borrowed fields. Shared map
references use call-scoped backing storage for eligible borrowed
values.

Run `node custom-test/rust-map-rows/run.js` to compare both compiler
modes and build the probe. Its executable in `custom-test/rust-map-rows/dist/`
checks composite keys, duplicate keys, and borrowed values. It prints
`42` and exits with status `42`.
