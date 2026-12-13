# Shared libraries with the standalone compiler

Set `projectKind: "shared-library"` in the `jayess` object of package.json
or pass it to either file API. The entry module must export at least one
Jayess function. Both APIs emit `src/lib.rs` and a C header at `headerPath`.
`compileFile()` also returns `libraryPath` and applies the package's
artifact version settings.

```json
{
  "name": "scoring",
  "version": "1.2.3",
  "jayess": {
    "projectKind": "shared-library",
    "catchExportErrors": true,
    "exportParameters": { "score": ["number", "number?"] },
    "exportReturns": { "score": "i16" }
  }
}
```

```js
export function score(base, bonus = 2) {
  return base + bonus;
}
```

The standalone C ABI supports numbers, booleans, UTF-8 strings, null, and
fixed-width integers. Append `?` for a nullable value. Required identifier
parameters and return values default to `number`. Declare the ABI for
default, rest, or destructured parameters explicitly. A `null` return
descriptor emits void. Use `exportParameters` and `exportReturns` to
declare fixed records, tuples, sequences, resizable arrays, and byte buffers.
[Standalone aggregate ABI](standalone-abi-aggregates.md) · [Standalone sequence ABI](standalone-abi-sequences.md)

Enable `catchExportErrors` for recoverable calls, including 64-bit integer
parameters and integer results. Read `ok` before reading the value or error
field and release the status exactly once with the corresponding
`jayess_free_status_<export>` function. The caller releases directly
returned strings and byte buffers with `jayess_free_buffer`. String inputs use
a readable buffer for the duration of the call. Invalid UTF-8 bytes
are decoded with replacement characters. [C status and ownership](native-export-status.md)

Module bindings initialize once per calling thread. An initialization
failure is reported by subsequent checked calls on the same thread.

Run `node custom-test/standalone-shared-library/run.js` to compare the two
generated projects and run a native host against the library. The host,
library, and C header are copied together to the probe's `dist/` directory.
