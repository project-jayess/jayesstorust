# Nested Rust sequences

`Vec<Vec<i16>>` maps to a Jayess sequence of numeric sequences. Pass fixed arrays, resizable arrays, or sequences with compatible nested values. Rows can have different lengths and can be empty. `Vec<u8>` continues to map to a byte handle when used as a row.

An outer borrowed slice such as `&[Vec<i16>]` borrows a temporary converted from the Jayess argument. A borrowed result is copied before those temporaries are dropped. Nested rows use owned Rust containers. An optional owned row such as `Option<Vec<String>>` can represent a missing row with `null`.

## Borrowed elements in nested rows

Nested vectors and boxed slices can contain shared references to supported
text, scalars, and byte buffers. The compiler allocates backing values for
the whole argument before assembling the references. Empty rows stay empty,
and missing optional rows stay null. Returned references are copied before
the backing storage is dropped.

```rust
pub fn mirror_labels<'a>(rows: &[Vec<&'a str>]) -> Vec<Vec<&'a str>> {
    rows.to_vec()
}
```

```js
import { mirror_labels } from "rust:borrowed-input-rows";

function main() {
  var text = "";
  for (const row of mirror_labels([["4"], [], ["2"]])) {
    for (const label of row) { text = `${text}${label}`; }
  }
  return text === "42" ? 42 : 1;
}
```

The same backing storage handles direct borrowed elements such as `&[&[u8; 2]]`.
Each present byte buffer must have exactly the declared length.
The planner also stores owned values behind shared fields such as
`&Option<i16>` and builds temporary vectors for fields such as `&[i16]`.

Run `node custom-test/rust-borrowed-input-rows/run-nested.js` to compare both
compiler modes and build the native probe. It prints `42` and saves the
executable in the probe's `dist/` directory.

## Owned elements

Run `node custom-test/rust-nested-sequences/run.js` to check ragged numeric rows, copied borrowed slices, and nullable UTF-8 rows in a boxed slice. The probe prints `42` and saves its executable under `custom-test/rust-nested-sequences/dist`.
