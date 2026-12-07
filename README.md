# jayesstorust

Jayess is a JavaScript-like native programming language designed for lexical scope, automatic scope-based memory handling, and no garbage collector. This project translates Jayess into Rust and can compile the generated Rust into a native executable.

## Project status

The compiler supports top-level functions, lexical bindings, conditional control flow, loops, fixed-shape objects, and closures with shared mutable captures. File-based compilation resolves static function imports and exports. See the [feature matrix](docs/feature-matrix.md) for the supported value and syntax forms.

## Workflows

| API | Result | Toolchain |
| --- | --- | --- |
| `transpile(source, options?)` | Returns Rust source for a self-contained Jayess module | Node.js |
| `transpileFile(entryFilename, targetDirname, options?)` | Writes a Cargo project and returns `{ manifestPath, entryPath }` | Node.js |
| `await compileFile(entryFilename, targetDirname, options?)` | Builds through Cargo and returns `executablePath` or `libraryPath` along with the project paths | Node.js and a Rust toolchain |

Use a new or empty output directory for file generation. You can build a previously generated project with `cargo build --manifest-path <output>/Cargo.toml`.

From this checkout, use `npm test` for automated checks. The [manual feature projects](custom-test/README.md) generate Rust, compile it, verify the native exit code, and print the path to the generated Rust.

Use `npm run dev -- <entry-file> [project-directory]` to rebuild and restart a native app while editing. [Development mode](docs/dev-mode.md)

- [Jayess programming language brief](docs/jayess-programming-language-brief.md)
- [Jayess language design](Jayess.md)
- [Rust backend documentation](docs/overview.md)
- [Implementation checklist](checklist.md)
- [Development roadmap](roadmap/README.md)
