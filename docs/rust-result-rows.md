# Returned Rust sequences with borrowed rows

Jayess can read borrowed fields inside rows returned by Rust vectors,
shared slices, and boxed slices. The bridge copies each row into Jayess
storage before the Rust arguments and their temporary backing buffers
are dropped. Tuples and fixed-size arrays keep their positional shape.
Optional rows and fields keep their usual presence rules.

```rust
pub fn rows(label: &str) -> Vec<Option<(&str, i16)>> {
    vec![Some((label, 19)), None, Some((label, 23))]
}
```

```js
import { rows } from "rust:result-rows";

function main() {
  var total = 0;
  for (const row of rows("ready")) {
    if (row === null) { continue; }
    const [label, score] = row;
    if (label === "ready") { total = total + score; }
  }
  return total;
}
```

A return sequence can contain `Result<T, E>` elements. The bridge
converts each `Ok` value in order. An `Err` with a supported display
type throws its message during the call. [Borrowed input rows](rust-borrowed-input-rows.md)
retain their backing values while the call runs and the result is copied.

Run `node custom-test/rust-result-rows/run.js` to compare transpile-only
output with the native build. The executable in `dist/` checks copied
byte buffers, static rows, and fallible elements, then prints `42`.
