# Shared Rust option references

Jayess can import Rust functions with `&Option<T>` parameters and
returns. For an input such as `&Option<String>`, pass `null` for `None`
or a string for `Some`. The compiler converts the value into a temporary
Rust option and keeps that storage alive for the call and result copying.

A shared return, including `&'static Option<T>`, becomes an independent
Jayess value. For example, changing a returned fixed array leaves the
Rust payload available for the next call. Options can also appear in
supported tuples and fixed arrays of references.

A nullable payload keeps its [presence array](rust-option-presence.md).
In particular, `Option<&Option<i16>>` uses `null` for a missing reference,
`[null]` for a reference to `None`, and `[42]` for a reference to `Some(42)`.
The probe's `inspect` function returns a native classification together
with a copy of the optional reference's value.

```js
import { inspect } from "rust:borrowed-options";

function main() {
  const [score, copied] = inspect([42]);
  if (copied === null || copied[0] !== 42) { return 1; }
  return score;
}
```

Run `node custom-test/rust-borrowed-options/run.js` to compare
transpile-only Rust with the native build. The probe writes an executable
to `dist/` that prints `42` and exits with status `42`.
