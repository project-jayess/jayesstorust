# Development workflow

Run `npm test` from the repository root. Automated tests live in `test/` and create disposable Cargo projects under `temp/`. Cargo-dependent tests run when Cargo is available.

Run the current manual project with:

```shell
node custom-test/arithmetic/run.js
```

The probe compares source-only emission with the generated Rust file, builds the Cargo project, and checks exit code 42. It prints the generated Rust path so it can be inspected. Other feature probes use the same workflow. [Manual feature projects](../custom-test/README.md)

When implementing a feature, exercise its normal compiler entry point in an automated test under `test/`. Add a small runnable program under `custom-test/<feature>/src/` for manual inspection. Keep each probe's generated Cargo project under `custom-test/<feature>/rust/` and native artifacts under that project's `target/`.
