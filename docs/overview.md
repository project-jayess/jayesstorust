# Jayess to Rust documentation

The Node.js compiler accepts Jayess functions, lexical bindings, control flow, closures, and static function modules. It can emit a Rust source string, write a Cargo project, or build and report an executable or shared library.

| Topic | Documentation |
| --- | --- |
| Language goals and runnable examples | [Jayess programming language brief](jayess-programming-language-brief.md) |
| Supported syntax and next language slices | [Feature matrix](feature-matrix.md) |
| Parameters, direct calls, and specialization | [Functions](functions.md) |
| Loop and switch semantics | [Control flow](control-flow.md) |
| Compiler stages and Rust ownership | [Compiler architecture](compiler-architecture.md) |
| JavaScript API and emitted files | [Generated project layout](generated-project-layout.md) |
| Package settings and executable icons | [Project settings](project-settings.md) |
| Compiler APIs for Jayess applications | [Jayess compiler library](standalone-compiler.md) |
| Static imports, exports, and reachability | [Module resolution](module-resolution.md) |
| Rust dependencies and the native ABI | [Native interop](native-interop.md) |
| Tests and manual feature projects | [Development workflow](workflow.md) |
| Library design and porting scope | [Standard library](standard-library.md) and [module inventory](standard-library-matrix.md) |
| Native GUI and off-screen rendering | [Skia architecture](gui-skia.md) |
| GUI controls, JSX, and interaction coverage | [Skia GUI component coverage](gui-components.md) |

The [implementation checklist](../checklist.md) tracks pending work and completed features.
