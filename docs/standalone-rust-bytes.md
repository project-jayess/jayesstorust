# Rust byte buffers in the standalone compiler

Use `fromArray` or `fromUtf8` from `jayess:bytes` to create a byte handle.
`toArray`, `toUtf8`, `length`, and `get` inspect its contents. `set` and
`fill` mutate the buffer through all aliases.

Rust byte vectors, fixed arrays, and owning slices take and return byte
handles. Owning inputs copy the bytes. Shared and mutable Rust references
to those shapes hold a borrow for the duration of the native call,
including `Pin` references and optional arguments.

```rust
pub fn add_point(points: &mut Vec<u8>) {
    points.push(23);
}
```

```js
import { add_point } from "rust:buffers";
import { fromArray, get } from "jayess:bytes";

function main() {
  const points = fromArray([19]);
  add_point(points);
  return get(points, 0) + get(points, 1);
}
```

The bridge acquires Rust borrows after evaluating the Jayess arguments.
Two shared borrows can overlap. Combining an exclusive borrow with
another borrow of the same handle raises a Jayess error before the Rust
function runs. Fixed-size borrows check the byte count. Returned
references are copied while the original borrow remains valid.

Rust input collections can contain shared or mutable byte views.
For example, `Vec<Option<Pin<&mut [u8; 2]>>>` accepts rows of byte handles
and `null`, and `Box<[&mut [u8]]>` accepts a list of mutable views. Jayess
keeps each handle and borrow alive through the call and result conversion.
Fixed arrays and shared borrowed collections can also hold these views.
For nested references such as `&[&[&[u8]; 2]]`, Rust receives a reference
to each staged collection while the underlying byte borrows stay active.

Run `node custom-test/standalone-rust-bytes/run.js` to verify alias
mutation, resizing, fixed lengths, overlapping borrows, and independent
returned buffers. The executable under `dist/` prints `42`.
Run `node custom-test/standalone-rust-byte-rows/run.js` to verify borrows
and alias checks across collection elements.
