# Static modules

Use `transpileFile()` or `compileFile()` for filesystem imports, re-exports, and built-ins with Cargo dependencies. These APIs load and validate the complete graph before writing Rust. `transpile()` resolves self-contained built-ins such as `jayess:console`, and reports a source-location diagnostic when a module needs the file API.

Modules can declare functions and top-level initialized `var` and `const` bindings. Imports may be named, default, namespace, side-effect, or a supported combination of default and named or namespace bindings. Export declarations directly, export local bindings under aliases, or re-export named or star exports. Named and namespace value imports read the exporting module's live state. Importers cannot reassign an imported binding.

A star re-export forwards named exports. Use `export { default } from "./mod.js"` or an explicit alias to forward a default export. Duplicate explicit export names and imports of ambiguous star exports produce diagnostics.

[Namespace value types](recursive-namespace-evidence.md) can provide inference evidence for recursive results, callable defaults, and local assignments.

Relative imports resolve source files with `.js`, `.jayess`, or `.mjs` extensions. Bare npm specifiers resolve installed packages through `node_modules`. Package exports support exact and patterned subpaths, ordered conditions, and fallback source lists. Packages without `exports` use the requested subpath, the top-level `jayess` string entry, `main`, or `index.js`. A `jayess` object contains project settings for the file APIs. Imported source must use supported Jayess syntax. Cycles, missing files, and missing exports produce diagnostics. [Package exports](npm-package-exports.md) · [Project settings](project-settings.md)

Each module initializes once per native thread. The entry wrapper initializes dependencies before their importers. Sibling dependencies run in source order, including re-exports. Executable initialization happens before Jayess `main()`. A shared-library entry initializes on the first exported call on that thread.

An initializer can suspend with [top-level `await`](module-await.md). Importers wait for its initialization to finish.

Rust imports in an installed package can use its [package-local Cargo manifest](npm-native-packages.md), including in relative modules within that package.

Named imports retain resolved call specializations and their transitive dependencies. Initializer code and its call dependencies are always retained. Default, namespace, side-effect, mixed imports, and external re-exports use conservative whole-module retention of available concrete function shapes. A top-level call that needs a local module binding whose type is still unknown during initialization receives a use-before-declaration diagnostic.
