# Standalone Rust scalar signatures

Use `signatures` under a `jayess.rustCrates` entry to declare typed Rust
functions. The file APIs use the same declarations for Rust generation and
native builds. [Rust crate settings](standalone-rust-imports.md)

```json
{
  "jayess": {
    "rustCrates": {
      "labels": {
        "path": "native",
        "signatures": {
          "label": { "parameters": ["&str", "bool"], "result": "Option<&str>" }
        }
      }
    }
  }
}
```

```js
import { label } from "rust:labels";
import { print } from "jayess:console";

function main() {
  print(label("ready", true) ?? "hidden");
}
```

| Rust signature type | Jayess value |
| --- | --- |
| `f64`, `f32` | Number |
| `i8` through `i128`, `u8` through `u128`, `isize`, `usize` | Number within the target type's range and Jayess safe integer limits |
| `bool` | Boolean |
| `String`, `&str` | String |
| `char` | String with one Unicode scalar value |
| `&'static str` as a result | String |
| `()` as a result | `null` |
| `Option<T>` for a supported scalar | That value or `null` |

The compiler checks known argument kinds and arity on direct calls. The
wrapper checks dynamic values, integer limits, and character counts. An
`&str` argument is borrowed for the call. A returned borrow is copied into
owned Jayess text before the call arguments leave scope. Aggregate types,
nested options, and Rust signature discovery remain in the parity checklist.

Run `node custom-test/standalone-rust-scalars/run.js` to compare the Rust
projects from both build modes and run the native probe. It prints `42`.
