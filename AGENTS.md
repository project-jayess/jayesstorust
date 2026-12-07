# Jayess to Rust

Keep compiler changes incremental and preserve the semantics in [Jayess.md](Jayess.md). Use JavaScript ES modules for the Node.js compiler and Rust for generated code and native runtime primitives.

- Organize implementation by lexer, parser/AST, semantic analysis, lifetime analysis, module resolution, Rust emission, and API. Give each module one responsibility.
- Keep `transpile()` deterministic and free of implicit filesystem access. Keep graph resolution and output writing in `transpileFile()`. Invoke Cargo only for explicit native compilation or test validation.
- Write generated projects and build artifacts under the requested output directory. Reject paths that escape it, avoid overwriting source or unrelated files, and keep module paths deterministic.
- Diagnose unsupported syntax, ownership shapes, and dependencies at the relevant compiler stage. Preserve the full lifetime of escaping values and drop ordinary locals at scope exit when permitted by Jayess semantics.
- Keep automated tests in `test/` and manual probes in `custom-test/`. Regenerate derived artifacts through the compiler.
- Track implementation slices in [checklist.md](checklist.md). Use the [development roadmap](roadmap/README.md) for pending feature scope and language details. Rust lowering and compilation follow [the current architecture](docs/compiler-architecture.md).
