# Module resolution

The [current module contract](../docs/module-resolution.md) covers supported source suffixes, exact package exports, live bindings, and per-thread initialization. Keep module discovery at transpile time.

## Exports and package diagnostics

- A star re-export forwards named bindings. Forward default exports explicitly with `export { default } from "./mod.js"` or an explicit alias. Diagnose duplicate exports and default imports through star-only bridges.
- Extend package entry selection only with a deterministic rule for the set of conditions and fallback order. Keep diagnostics distinct for a missing package, an installed package without a supported entry, an unsupported output artifact, and source that fails to parse as Jayess.
- Keep source packages and native dependencies explicit. Installed Jayess dependencies can declare their crate dependencies through the [package-local Cargo manifest](../docs/npm-native-packages.md).

## Reachability

Named imports preserve selected declarations, required module initialization, reachable helpers, and their native dependencies. A whole-module fallback must preserve initialization or exports that cannot be pruned safely. Verify negative cases in the generated project, including unused runtime fragments and dependencies.

## Async initialization

Top-level `await` remains a separate module-only feature candidate. Before allowing it, define when an importer can execute, how failures flow through the dependency graph, and how cycles are diagnosed. Preserve dependency-first, once-per-thread initialization for the synchronous graph. [Async scheduling](async.md)
