# Rust `Result` parameters

Jayess passes `Result<T, E>` to imported Rust functions using a record with
two fields. Put the active payload in a single-element array and set the other
field to `null`.

| Rust parameter value | Jayess argument |
| --- | --- |
| `Ok(42)` | `{ ok: [42], err: null }` |
| `Err("measurement unavailable".to_owned())` | `{ ok: null, err: ["measurement unavailable"] }` |
| `Ok(())` | `{ ok: [null], err: null }` |

Both fields are required and either field order works. The compiler checks
the field and payload types during transpilation. A record with both arrays
present or both fields null throws a catchable exception at the call.

Parameters can use the Rust prelude name, `core::result::Result`,
`std::result::Result`, or a supported alias. Both payload types must have
Jayess-to-Rust conversions. An outer `Option<Result<T, E>>` uses `null` for
the absent record. Supported owned payloads can also be passed in sequences
of results. Shared references such as `&Result<&str, i16>` use storage that
lives through the native call and conversion of the return value.

Returned results continue to convert `Ok` to a Jayess value and throw the
display text from supported `Err` values. [Rust return conversions](native-interop.md#recoverable-rust-errors)

```js
import { score } from "rust:result-probe";

function main() {
  return score({ ok: [42], err: null });
}
```

Run `node custom-test/rust-result-parameters/run.js` to transpile, build, and
run the example project. The executable prints `42`, exits with status `42`,
and is copied to `custom-test/rust-result-parameters/dist/`. Generated Rust and
Cargo build files go into `temp/`.
