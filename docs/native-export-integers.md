# Fixed-width integers in shared libraries

Use integer descriptors in `exportParameters` and `exportReturns` to
choose C integer layouts for whole parameters and return values.
The supported widths are 8, 16, 32, and 64 bits, signed or unsigned.
For example, `"i16"` generates `int16_t` and `"u64"` generates
`uint64_t`. Jayess code receives and returns ordinary `number` values.

```js
const options = {
  projectKind: "shared-library",
  catchExportErrors: true,
  exportParameters: { score: ["i16", "u64"] },
  exportReturns: { score: "i16" },
};

await compileFile("./library.js", "./temp/score-library", options);
```

Append `?` for a nullable integer. The generated C structure has a
`uint8_t present` flag followed by the integer field. A zero input flag
ignores the payload. A null return uses zero for both fields.

An 8-, 16-, or 32-bit input converts exactly to a Jayess number. A
64-bit input must be within the Jayess safe integer range. Integer
returns must be whole numbers within the selected C type's range.
64-bit returns also require a safe integer. These fallible conversions
require `catchExportErrors: true` so the native caller receives a
status with an owned error message. [Shared-library status ABI](native-export-status.md)

Run `node custom-test/shared-library-integers/run.js` to compare the
Rust, Cargo manifest, and C header from both build modes. The host
executable under `custom-test/shared-library-integers/dist/` loads its
adjacent library and prints `42` after checking exact conversions,
nullable values, and conversion errors.
