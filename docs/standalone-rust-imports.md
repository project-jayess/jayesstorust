# Rust imports in the standalone compiler

Use Cargo dependency declarations for [signature discovery](standalone-cargo.md#discover-rust-signatures)
or declare Rust imports under `jayess.rustCrates` in `package.json`. Use
`functions` for a map of names to argument counts for `f64` calls, or
`signatures` for typed calls. A local path is relative to the manifest.
`packageName` identifies the Cargo package when it differs from the `rust:`
import name. [Typed scalar signatures](standalone-rust-scalars.md)

```json
{
  "jayess": {
    "rustCrates": {
      "math": {
        "packageName": "example-math",
        "path": "./native",
        "functions": { "add": 2 }
      }
    }
  }
}
```

```js
import { add } from "rust:math";

function main() {
  return add(19, 23);
}
```

The Rust function accepts `f64` arguments and returns an `f64`.

```rust
pub fn add(left: f64, right: f64) -> f64 {
    left + right
}
```

The compiler checks argument counts and any value kinds it can establish during transpilation. The generated wrapper validates other values at the call and returns a Jayess number.

Use a `version` declaration for a Cargo registry dependency. Legacy `jayess.json` declarations can also supply `rustCrates`. Aliases that name the same package and source share one Cargo dependency. Conflicting sources produce a diagnostic. `transpileFile()` writes the Cargo project and its wrappers. `compileFile()` invokes Cargo to build it.

Use the matching `[dependencies]` entry in Cargo.toml when Cargo already
holds the source and feature settings. [Standalone Cargo dependencies](standalone-cargo.md)

Typed signatures also support [owned vectors and fixed arrays](standalone-rust-collections.md),
[owning and pinned Rust pointers](standalone-rust-pointers.md), and
[shared collection views](standalone-rust-views.md). A byte handle can
be borrowed mutably during a Rust call. [Standalone Rust byte buffers](standalone-rust-bytes.md)

Run `node custom-test/standalone-rust-crate/run.js` for a local crate example. The resulting executable prints `42`. [Probe settings](../custom-test/standalone-rust-crate/package.json)

## Rust imports from installed packages

A Jayess npm package can declare its Rust imports in `jayess.rustCrates`
in its own `package.json`. The declaration applies to the package's source
modules even when a relative import reaches them first. The consuming
project's selected `package.json` can override a declaration by alias.
The nearest `jayess.json` to the entry
file supplies fallback aliases. Local paths resolve relative to the
manifest that declared them.

Run `node custom-test/standalone-npm-rust/run.js` to build a consuming
application that uses the same `rust:` alias from two installed packages.
Its executable prints `42`.
