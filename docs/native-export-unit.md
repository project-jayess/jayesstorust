# Null and empty shapes in shared libraries

Use `"null"` in `exportParameters` for a value that is always Jayess `null`.
A standalone null parameter uses `uint8_t`. A function that returns `null`
directly uses `void` as its C return type.

Null fields inside records and fixed arrays use `uint8_t` in their normal
positional slots. For example, `{ $nullable: ["null"] }` accepts either
`null` or `[null]`. Its `present` flag distinguishes the two values.
Input placeholder bytes are ignored, and the library initializes output
placeholder bytes to zero.

Empty fixed arrays and records use their usual generated struct names with
a single `uint8_t reserved` field. Use `[]` or `{}` as an argument descriptor
to select the Jayess shape. The library ignores the input byte and returns
zero in the output byte.

Use `{ $sequence: "null" }` for a sequence of null values. Its C view has
one `uint8_t` per entry and keeps the usual pointer and length fields.
An owned result has the same number of entries, all zero. Release it with
`jayess_free_null_sequence` from the generated header.

Run `node custom-test/shared-library-unit/run.js` to compare the generated
Rust and C header in both compiler modes, then build a native host. The
host prints `42` after exercising the layouts. The host, shared library,
and header are saved together in `custom-test/shared-library-unit/dist/`.
