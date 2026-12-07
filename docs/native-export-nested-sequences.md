# Nested sequences in shared libraries

Nest `$sequence` descriptors in `exportParameters` to pass a sequence
of sequences through the C ABI. For example,
`{ $sequence: { $sequence: "number" } }` describes numeric rows.
Each row has its own pointer and length, so rows can have different lengths.

Wrap a row descriptor with `$nullable` to make the row optional. Add
`?` to the scalar type to make its entries optional. The ABI stores
these presence flags separately, so a null row, an empty row, and a
row containing null entries remain distinct.

The generated header lists the layouts and release functions. Keep the
input descriptors and their referenced memory valid for the duration of
the call. Release a returned sequence with its outer release function.
It recursively releases owned rows and any strings or byte buffers they
contain.

Run `node custom-test/shared-library-buffers/run.js` to verify both
compiler modes and exercise a native round trip with nullable byte rows.
