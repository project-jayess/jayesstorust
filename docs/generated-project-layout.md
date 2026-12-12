# Generated Rust project

```js
import { compileFile, transpile, transpileFile } from "jayesstorust";

const rust = transpile("function main() { return 6 * 7; }");
const project = transpileFile("src/main.js", "out/source");
const build = await compileFile("src/main.js", "out/native");
```

- `transpile()` returns a Rust string and performs no file I/O. Pass `{ filename }` to set the name in syntax diagnostics.
- `transpileFile()` writes `Cargo.toml`, an entry source file, and separate Rust files for selected dependencies. It returns absolute `manifestPath` and `entryPath` values.
- `compileFile()` invokes Cargo and writes build output under the project's `target/` directory. It returns `executablePath` or `libraryPath`, including the package version by default when one is available. The generated source remains available if Cargo fails.

Use a new or empty output directory for each file API call. To build an existing generated project, run `cargo build --manifest-path out/source/Cargo.toml`.

The file APIs read build settings from the `jayess` object in the entry
package's `package.json`. Options passed in the API call take precedence.
Pass `{ packageJson: "path/to/package.json" }` to select a specific file.
[Project settings and executable icons](project-settings.md)

Reachable asset-packing calls copy input files into the generated `src/` directory under names derived from their contents. Keep those files with the Rust sources when building the project. [Packed fonts](bitmap-font-files.md#pack-a-font-into-the-project) · [Packed XML and images](skia-packed-assets.md)

Automatic project selection emits `src/main.rs` when the entry module declares a valid `main()`. Otherwise it emits `src/lib.rs` for source generation. Use the explicit shared-library project kind to generate callable native exports. [Native interop](native-interop.md)
