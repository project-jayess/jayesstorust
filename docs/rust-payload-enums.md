# Rust `ControlFlow` and `Bound`

Jayess imports Rust functions that take or return `core::ops` or `std::ops`
`ControlFlow<Break, Continue>` and `Bound<T>`. Standard type aliases resolve
to the same conversions. The `ControlFlow` continuation type defaults to `()`.

Each value becomes a fixed record with one nullable singleton array per
payload variant. A singleton `[null]` therefore means a present variant
whose payload is null. Both fields must be supplied when constructing a
record for Rust. They can appear in either order.

| Rust value | Jayess value |
| --- | --- |
| `ControlFlow::Break(value)` | `{ breakValue: [value], continueValue: null }` |
| `ControlFlow::Continue(value)` | `{ breakValue: null, continueValue: [value] }` |
| `Bound::Included(value)` | `{ included: [value], excluded: null }` |
| `Bound::Excluded(value)` | `{ included: null, excluded: [value] }` |
| `Bound::Unbounded` | `{ included: null, excluded: null }` |

`ControlFlow` requires exactly one present variant. `Bound` permits at most
one. The compiler checks field shapes while transpiling. If a record has
an invalid combination of present variants at runtime, the call throws a
catchable error. An outer Rust `Option` uses `null` for the entire absent
record, so it stays distinct from an unbounded value.

Shared arguments use call-scoped Rust storage. Shared returns copy the active
payload before the borrow ends. Sequences support enums with owned payloads.
Payloads use the usual conversions for Rust numbers, strings, and aggregates.

```js
import { echo_flow } from "rust:enum-probe";

function main() {
  const result = echo_flow({ breakValue: [42], continueValue: null });
  return result.breakValue?.[0] ?? 1;
}
```

Run `node custom-test/rust-payload-enums/run.js` to compare source-only and
native builds with the bundled Rust crate. The executable prints `42`,
exits with status `42`, and is saved under `custom-test/rust-payload-enums/dist/`.
