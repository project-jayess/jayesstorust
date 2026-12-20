# Jayess to Rust

Keep compiler changes incremental and preserve the semantics in [Jayess.md](Jayess.md). Use JavaScript ES modules for the Node.js compiler and Rust for generated code and native runtime primitives.

- Organize implementation by lexer, parser/AST, semantic analysis, lifetime analysis, module resolution, Rust emission, and API. Give each module one responsibility.
- Keep `transpile()` deterministic and free of implicit filesystem access. Keep graph resolution and output writing in `transpileFile()`. Invoke Cargo only for explicit native compilation or test validation.
- Write generated projects and build artifacts under the requested output directory. Reject paths that escape it, avoid overwriting source or unrelated files, and keep module paths deterministic.
- Diagnose unsupported syntax, ownership shapes, and dependencies at the relevant compiler stage. Preserve the full lifetime of escaping values and drop ordinary locals at scope exit when permitted by Jayess semantics.
- Keep automated tests in `test/` and manual probes in `custom-test/`. Regenerate derived artifacts through the compiler.
- Track pending work and completed implementation slices in [checklist.md](checklist.md). Rust lowering and compilation follow [the current architecture](docs/compiler-architecture.md).

## Out-of-the-box design

- Give common operations a direct source form and useful defaults. Infer types and lifetimes where the source makes them clear. Resolve dependencies and generate the Rust project through the compiler.
- Keep native window and dialog APIs focused on platform services. Applications can supply their own drawing and input behavior. [Design philosophy](docs/design-philosophy.md)
