# Jayess language design

Jayess uses JavaScript-like syntax and compiles to native code through Rust. Jayess defines its own semantics across parsing, module resolution, lifetime analysis, and code generation.

## Scope and values

- `var` declares a block-scoped mutable binding. `const` declares a binding that cannot be reassigned.
- `null` is the sole built-in missing-value sentinel.
- Truthiness follows Jayess rules. Empty strings, arrays, objects, maps, and sets are falsey.
- Equality compares values of the same runtime kind. Composite values and runtime handles compare by identity. Numeric operators do not coerce strings or booleans.
- Local values are eligible for cleanup at scope exit. Values that escape through returns, captures, or storage must remain valid for their required lifetime. Rust ownership, borrowing, and explicit runtime ownership support these semantics without garbage collection.

## Modules and standard library

- Resolve the closed import/export graph during transpilation. Support relative Jayess modules and Jayess source packages resolved through npm package metadata.
- Reserve `jayess:*` for Jayess standard-library modules. Prefer higher-level libraries written in Jayess and keep Rust primitives focused.
- Use named imports to retain reachable declarations, dependencies, and runtime support where proven safe. Preserve whole modules for default, namespace, side-effect, and mixed imports, and when side effects, cycles, or re-exports prevent safe pruning.
- Keep native rendering layered across `jayess:color`, `jayess:image`, `jayess:canvas`, `jayess:window`, and `jayess:gpu`. Canvas uses off-screen rendering and XML shape scenes with explicit updates and presentation.
- Use Skia through `skia-safe` as the native 2D renderer for GUI and off-screen canvas. Keep window lifecycle, input, and frame presentation in the platform adapter. [Native rendering architecture](docs/gui-skia.md)

## Language non-goals

- `let` and JavaScript-style hoisted or function-scoped `var`.
- Dynamic `import()`, runtime source discovery, implicit browser globals, `eval(...)`, `Function(...)`, and `with`.
- A separate `undefined` value or a JavaScript `Promise` runtime. Jayess owns its `async` and `await` semantics.
- Regex literals and ambient `RegExp`. Regex functionality belongs in `jayess:regex`.
- Browser layout and HTML/CSS rendering in canvas, a bundled GUI toolkit, and a built-in database module or SQLite adapter.

The [development roadmap](roadmap/README.md) provides design details for later implementation slices.
