# Language feature matrix

| Feature | Rust backend status |
| --- | --- |
| Entry point | A zero-parameter `function main()` that returns a number on every path |
| Expressions | Numbers, booleans, null, strings, arithmetic, numeric ordering, exact-kind equality, short-circuit `&&` and `\|\|`, nullish coalescing with `??`, and conditional expressions with `?:` |
| Comments | Line and block comments |
| Bindings | Initialized `var` and `const`, top-level state, assignment within a binding's inferred type, nested lexical blocks, and shadowing |
| Functions | Direct-call specialization, defaults, rest, destructured parameters, arrows, callable values, and mixed returns. Typed callbacks support defaults, rest bindings, and computed keys. [Function rules](functions.md) |
| Optional access | `value?.field`, `value?.[key]`, and `callback?.(args)` return `null` for a null receiver. The key and call arguments are evaluated only on the present path. |
| Control flow | `if`, `else if`, `while`, classic `for`, `do...while`, `for...of` and `for...in` over supported values, and `switch` with computed case labels. [Control-flow rules](control-flow.md) |
| Aggregates and closures | Fixed-shape arrays and objects with same-type writes, nested declaration and assignment patterns, and escaping closures with shared captures. [Aggregate syntax and ownership](aggregates.md) |
| Static imports and exports | Relative files and supported npm package entries, with live bindings and ordered initialization. [Module contract](module-resolution.md) |
| Classes | Named declarations, public and private fields and methods, constructors, computed string keys, public method values, generator and async methods, static blocks, and single inheritance. [Classes](classes.md) · [Initializer method calls](class-initializer-methods.md) · [Derived instances](class-instance-inheritance.md) · [Static inheritance](class-static-inheritance.md) |
| Async generators | Named functions, expressions, and class methods with `await`, `yield`, delegation, typed completion, and `for await...of`. [Async generators](async-generators.md) |
| Dynamic collection shapes and other language features | Tracked in the [implementation checklist](../checklist.md) |
| Standard library | [Console](console.md), [Skia raster](skia-canvas.md), [GPU canvases](skia-gpu-canvas.md), [XML scenes](skia-xml-scene.md), and [native windows](window.md). See the [module inventory](standard-library-matrix.md) for available APIs. |

Arithmetic lowers to Rust `f64`. The native entry wrapper converts the return value with Rust's `as i32` cast and passes it to `std::process::exit`. The host determines how callers observe the exit code. The [language design](../Jayess.md) defines permanent language non-goals.
