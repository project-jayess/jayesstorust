# Jayess language design

Jayess uses JavaScript-like syntax and compiles to native code through Rust. Jayess defines its own semantics across parsing, module resolution, lifetime analysis, and code generation.

## Out-of-the-box design

Write the operation or result the program needs in a direct form. Jayess provides useful defaults and infers types and value lifetimes where the source makes them clear. For file-based builds, the compiler resolves imports and generates the Rust project. Application code supplies the data, actions, and settings that matter to the program. [Design philosophy](docs/design-philosophy.md)

Use JSX expressions to compose typed markup from tags, values, and Jayess functions. [JSX markup](docs/scene-markup.md)

## Scope and values

- `var` declares a block-scoped mutable binding. `const` declares a binding that cannot be reassigned.
- `null` is the sole built-in missing-value sentinel.
- Truthiness follows Jayess rules. Empty strings, arrays, objects, maps, and sets are falsey.
- Equality compares values of the same runtime kind. Composite values and runtime handles compare by identity. Numeric operators do not coerce strings or booleans.
- Local values are eligible for cleanup at scope exit. Values that escape through returns, captures, or storage must remain valid for their required lifetime. Rust ownership, borrowing, and explicit runtime ownership support these semantics without garbage collection.

## Modules and standard library

- Resolve the closed import/export graph during transpilation. Support relative Jayess modules and Jayess source packages resolved through npm package metadata.
- Assemble `partial(class Name { ... });` declarations into one class, with optional recursive source discovery through `jayess.dirs`. [Partial classes](docs/partial-classes.md)
- Reserve `jayess:*` for Jayess standard-library modules. Prefer higher-level libraries written in Jayess and keep Rust primitives focused.
- Use named imports to retain reachable declarations, dependencies, and runtime support where proven safe. Preserve whole modules for default, namespace, side-effect, and mixed imports, and when side effects, cycles, or re-exports prevent safe pruning.
- Expose window lifecycle, native input, RGBA frame presentation, and OS dialogs as platform primitives. [Native windows](docs/window.md) · [Native dialogs](docs/dialog.md)

## Language non-goals

- `let` and JavaScript-style hoisted or function-scoped `var`.
- Dynamic `import()`, runtime source discovery, implicit browser globals, `eval(...)`, `Function(...)`, and `with`.
- A separate `undefined` value or a JavaScript `Promise` runtime. Jayess owns its `async` and `await` semantics.
- Regex literals and ambient `RegExp`. Regex functionality belongs in `jayess:regex`.
- A built-in database module or SQLite adapter.

The [implementation checklist](checklist.md#pending-work) tracks pending work.
