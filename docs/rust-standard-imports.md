# Standard-library imports in Rust signatures

Jayess can resolve named imports and module aliases from Rust's
`std`, `core`, and `alloc` libraries when discovering imported
function signatures.

```rust
use core::option::Option as Maybe;
use std::{collections as tables, io as outcome};

pub fn checksum(values: Maybe<tables::VecDeque<i16>>) -> outcome::Result<i16> {
    Ok(values.unwrap_or_default().into_iter().sum())
}
```

Grouped imports, explicit roots such as `::core`, and local rename
chains resolve before ABI validation. Once resolved, the argument and
result types use the same conversions and ownership checks as their
qualified spellings. For example, an imported `PathBuf` still needs
an explicit conversion to a supported Jayess value.

Run `node custom-test/rust-standard-imports/run.js` to compare
transpile-only and native-build output and execute the probe. It
prints `42` and saves its executable in
`custom-test/rust-standard-imports/dist/`.
