# Publishing Rust-backed Jayess packages

Publish the Jayess library as an npm source package. Include its `jayess` export, the Jayess modules it imports, and a `Cargo.toml` at the package root. For a bundled crate, include the crate's own manifest and Rust sources.

```json
{
  "name": "@example/math",
  "version": "1.0.0",
  "exports": { ".": { "jayess": "./src/index.jayess" } },
  "files": ["src", "native", "Cargo.toml"]
}
```

Declare a bundled crate with a path relative to the package manifest. For example, the following dependency is imported by Jayess modules as `rust:math`.

```toml
[dependencies]
math = { package = "example-math", path = "native" }
```

The compiler checks the enclosing npm package's manifest for Rust imports in its entry point and relative modules. If the package has no declaration for the import, the compiler uses the consuming project's configuration. An explicit `rustCrates` API override still takes precedence. Matching Cargo sources can share one generated dependency across aliases. Competing sources for the same Cargo package produce a diagnostic.

For a crates.io dependency, you can declare a Cargo version range such as `example-math = "^1"`. With `compileFile()`, Cargo resolves an unlocked range or missing registry source before the compiler inspects signatures. The generated Cargo project pins the inspected version so the build uses the same crate. Resolution uses a temporary manifest in the build output directory and leaves the installed package intact. [Cargo metadata](https://doc.rust-lang.org/cargo/commands/cargo-metadata.html)

`transpileFile()` never invokes Cargo. Registry imports need an exact version or an unambiguous entry in a shipped `Cargo.lock`, and the source must already be in the local Cargo cache. If the package ships a buildable manifest, run `cargo fetch --manifest-path node_modules/@example/math/Cargo.toml` to populate the cache and resolve the lockfile. Bundled path crates can be inspected directly in both modes.

Run `node custom-test/npm-rust-package/run.js` to stage an npm package in `temp/`, generate the Rust project, and build and run the native probe. The consuming app needs no Cargo dependency declaration for the bundled crate.

Run `node custom-test/registry-source/run.js` to test cold-cache compilation with a local Cargo source fixture.
