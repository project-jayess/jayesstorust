# Rust collection views in the standalone compiler

The Rust bridge accepts shared `&[T]`, `&Vec<T>`, and `&[T; N]` inputs
and results for supported element types, including `Pin` over those views.
Slice and vector inputs accept a Jayess array or immutable sequence. A
fixed array input checks its width. Slice and vector results are copied
into immutable Jayess sequences, and fixed array results remain fixed.

```rust
use std::pin::Pin;

pub fn tail(input: Pin<&[i16]>) -> Pin<&[i16]> {
    Pin::new(&input.get_ref()[1..])
}
```

```js
import { tail } from "rust:views";

function main() {
  const values = tail([0, 42]);
  return values[0];
}
```

The bridge builds temporary Rust storage before the call and keeps it alive
until the returned contents have been copied. Options, owning pointers,
vectors, and fixed arrays can contain views.
Input borrows must fit the call. The compiler diagnoses explicit `'static`
inputs and shared collection inputs whose elements need another collection
view. Mutable references to byte collections use the byte-buffer bridge.
[Mutable byte buffers](standalone-rust-bytes.md)

Run `node custom-test/standalone-rust-views/run.js` to compare the generated
Rust and execute a native probe with pinned, fixed, and nested views. The
probe prints `42` and saves the executable under its `dist/` directory.
