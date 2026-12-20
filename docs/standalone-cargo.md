# Cargo dependencies in the standalone compiler

Use `jayess.rustCrates` in `package.json` to declare callable Rust functions.
If a declaration leaves out its path and version, the compiler reads the
dependency with the same alias under `[dependencies]` in Cargo.toml.

```json
{
  "jayess": {
    "cargoManifest": "native/Cargo.toml",
    "rustCrates": {
      "math": { "functions": { "add": 2 } }
    }
  }
}
```

```toml
[dependencies]
math = { package = "example-math", path = "math", features = ["checked"], default-features = false }
```

```js
import { add } from "rust:math";

function main() {
  return add(19, 23);
}
```

Cargo paths are relative to the Cargo manifest. With no explicit Cargo
manifest, the compiler searches upward from the entry file. Imports from
an installed Jayess package check its own Cargo.toml first.
`jayess.cargoManifest` is relative to package.json. Both file APIs accept
`{ cargoManifest: "path/to/Cargo.toml" }` to select it from the working directory.
Both also accept a direct `rustCrates` map. Paths in this map resolve from
the caller's working directory. [Standalone compiler options](standalone-project-options.md)

The compiler accepts local and crates.io dependencies. Aliases that resolve
to the same source share a generated dependency with the combined features.
Default features are enabled if an alias requires them. Explicit signatures
override discovery. [Typed Rust signatures](standalone-rust-scalars.md)

Run `node custom-test/standalone-cargo/run.js` to build a crate using two
aliases and check `jayess:toml` at runtime. The executable prints `42`.

## Discover Rust signatures

For a local dependency, omit its explicit signature map to read signatures
from its Cargo library source, including a custom `[lib].path`. Use a Rust
import alias from `[dependencies]` directly when Cargo supplies the source.

```toml
[dependencies]
math = { package = "example-math", path = "math" }
```

Discovery reads safe synchronous public functions, including named and glob
re-exports through local modules. Supported types include sized values in
owned and pinned pointers. Use explicit signatures for conditional items.
[Supported Rust imports](standalone-rust-imports.md)

For crates.io, `transpileFile()` reads already extracted source for an
exact version such as `"=0.1.2"` or one matching version in Cargo.lock.
It pins the generated dependency and reports missing source before writing
the project. Explicit signatures allow source-only generation with a
version range and normal Cargo resolution at build time.

`compileFile()` uses Cargo metadata when discovery needs an uncached source
or must resolve a version range. It supplies the dependency's features and
honors Cargo's registry, vendor, and offline settings. It pins the selected
version in the generated project. The metadata workspace is created and
removed inside the requested output directory. The original Cargo manifest
and lockfile stay in the source project.

Run `node custom-test/standalone-rust-discovery/run.js` for a local crate.
Run `node custom-test/standalone-rust-registry/run.js` to build the registry
example on a machine with `dpi 0.1.2` in the Cargo cache.
Run `node custom-test/standalone-rust-registry/run-uncached.js` to verify
native resolution with an empty cache and a local vendor directory. The
probe works offline and saves the executable in `dist/`.
