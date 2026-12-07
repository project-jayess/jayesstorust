# Recoverable shared-library calls

Pass `{ projectKind: "shared-library", catchExportErrors: true }` to `transpileFile` or `compileFile` to generate status returns for each exported function. This option changes the exported ABI. Rebuild the host against the generated C header.

Every status has an `ok` flag and an `error` buffer. When `ok` is one, read the `value` field for an export that returns a value. A successful void export has no value field. Release any owned resources in successful results using the ordinary ABI release functions.

When `ok` is zero, read the UTF-8 message in `error` and release it with `jayess_free_buffer`. The value field, when present, is zero-initialized. Check the status flag even when the error message is empty.

You can instead [release the complete status](native-export-release.md)
with the generated `jayess_free_status_<export>` function.

The wrapper catches Jayess throws and unwinding Rust panics. An unsuccessful call can still have side effects. If module initialization fails, later calls on that thread report that initialization did not complete.

Run `node custom-test/shared-library-status/run.js` to generate the library and run a native host against aggregate and void exports. The host prints `42` and is copied beside the library and C header under `custom-test/shared-library-status/dist`.
