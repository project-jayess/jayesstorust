# Rust collections in the standalone compiler

Use owned Rust vectors and fixed arrays containing supported scalars,
nullable elements, or other supported collections. The standalone compiler
can discover these signatures from Cargo dependencies or read them from
`jayess.rustCrates`. [Rust signature discovery](standalone-cargo.md#discover-rust-signatures)

```rust
pub fn totals(rows: Option<Vec<[i16; 2]>>) -> Vec<i16> {
    rows.into_iter().flatten().map(|[left, right]| left + right).collect()
}
```

```js
import { totals } from "rust:collections";

function main() {
  var sum = 0;
  for (const row of totals([[19, 1], [1, 21]])) {
    sum = sum + row;
  }
  return sum;
}
```

Vector parameters copy elements from a Jayess array or immutable sequence.
Fixed array parameters use fixed arrays and check their lengths before
calling Rust. The compiler accepts dimensions from 0 through 32 and up to
256 expanded slots across nested dimensions. Returned vectors are immutable
sequences, and returned fixed arrays retain their shapes. Returned string
references are copied before the Rust call's borrowed inputs go out of scope.

Collection inputs support owned string elements. Shared Rust collections
use call-scoped backing storage. Collections of borrowed input strings
remain in the broader Node-hosted bridge. Rust byte vectors and arrays
use the separate byte-buffer representation.
[Standalone collection views](standalone-rust-views.md) · [Standalone byte buffers](standalone-rust-bytes.md)

Run `node custom-test/standalone-rust-collections/run.js` to build the
probe and verify nested arrays, nullable elements, borrowed results, and
length diagnostics.
