# Rust functions with const array lengths

Jayess can call imported Rust functions that declare `usize` const
parameters for fixed array lengths. Each call supplies the lengths
through the inferred shapes of its fixed-array arguments. The compiler
checks the concrete Rust signature and writes the const arguments before
any native build.

```rust
pub fn copy_row<const N: usize>(row: &[i16; N]) -> &[i16; N] {
    row
}
```

```js
import { copy_row } from "rust:const-functions";

function main() {
  const [left, right] = copy_row([19, 23]);
  return left + right;
}
```

Here the emitted Rust calls `copy_row::<2>`. Another call can use a
different length and receive a correspondingly sized Jayess array.
Borrowed results are copied into Jayess storage under the usual Rust
interop rules.

Length evidence can come from nested fixed arrays and arrays inside
tuples, boxes, or present options. A Rust type alias can name these
shapes, and multiple dimensions can be inferred independently. If
several arguments or rows constrain the same parameter, their lengths
must agree. An empty array supplies its own length of zero, with no
element to supply an inner dimension.

A return type, absent option, resizable array, or byte buffer alone
cannot supply a fixed dimension. A byte buffer can still pass to a
concrete Rust byte-array parameter when another argument supplies the
length. Existing ABI layout limits apply, and the compiler diagnoses
conflicts and missing lengths in transpile-only mode.

Run `node custom-test/rust-const-functions/run.js` to compare both
compiler modes and build the included Rust crate and Jayess program.
The executable under `custom-test/rust-const-functions/dist/` prints `42`.
