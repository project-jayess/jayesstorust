# Borrowed fields in Rust sequence arguments

Rust vectors, shared slices, and boxed slices can receive tuple or fixed
array rows with shared references to supported scalar, text, and byte
values. A row or a field can be optional. Nested fixed arrays and tuples
retain their positional layout.

```rust
pub fn total(rows: &[Option<(&str, [&i16; 2])>]) -> i16 {
    rows.iter()
        .flatten()
        .map(|(_, [left, right])| *left + *right)
        .sum()
}
```

```js
import { total } from "rust:borrowed-input-rows";

function main() {
  return total([null, ["scores", [19, 23]]]);
}
```

The compiler converts and allocates every backing row before creating
the references. Rust receives shared views of copied inputs and takes
ownership of the row's by-value fields, including move-only values such
as mutexes. The backing rows stay alive through the call and any
[return conversion](rust-result-rows.md) that reads from them.

Shared text views include `&str`, native paths, OS strings, and C strings.
The usual UTF-8, C string NUL, byte-array length, and numeric range
checks apply before Rust is called. The references are scoped to that
call.

[Nested Rust sequences](rust-nested-sequences.md#borrowed-elements-in-nested-rows)
use the same backing storage for owned vector and boxed-slice rows with
borrowed elements.

[Rust pointers with borrowed contents](rust-borrowed-pointer-rows.md)
reuse row storage for boxed, shared, and pinned owners.

Run `node custom-test/rust-borrowed-input-rows/run.js` to verify both
compiler modes. The executable in `dist/` checks nested borrowed
fields, optional rows, and returned copies, then prints `42`.
