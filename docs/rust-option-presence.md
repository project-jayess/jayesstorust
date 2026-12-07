# Rust options with nullable payloads

`None` maps to Jayess `null`. `Some(value)` normally maps to the
converted payload. If the payload already has a nullable Jayess type,
the compiler puts it in a one-element fixed array to keep the outer
presence visible. The same rule applies when the payload is unit `()`.

| Rust type | Rust value | Jayess value |
| --- | --- | --- |
| `Option<i16>` | `Some(42)` | `42` |
| `Option<()>` | `Some(())` | `[null]` |
| `Option<Option<i16>>` | `None` | `null` |
| `Option<Option<i16>>` | `Some(None)` | `[null]` |
| `Option<Option<i16>>` | `Some(Some(42))` | `[42]` |
| `Option<Poll<i16>>` | `Some(Poll::Ready(42))` | `[[42]]` |

For an imported Rust function with an `Option<Option<i16>>` parameter,
pass any of the three shapes directly. The probe's `state` function
returns `0`, `1`, or the supplied number to demonstrate the distinction.

```js
import { state } from "rust:option-probe";

function main() {
  if (state(null) !== 0 || state([null]) !== 1) { return 1; }
  return state([42]);
}
```

The layout is recursive and applies inside supported aggregate fields
and sequence entries. Wrappers such as `Box` and `Rc` preserve the
wrapped value's Jayess shape. Supported borrows use call-scoped input
storage and copy the payload on return. Conversions still check the
declared Rust type.

The same layout applies to [shared Rust option references](rust-borrowed-options.md).

Run `node custom-test/rust-option-presence/run.js` to compare
transpile-only Rust with the native build. The executable in `dist/`
prints `42` and exits with status `42`.
