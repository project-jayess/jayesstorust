# Sequences of records and tuples in shared libraries

A `$sequence` descriptor can contain a fixed record or tuple shape. For
example, `{ $sequence: { score: "number", name: "string" } }` describes a
sequence of records. The generated C header lists each record's positional
fields in descriptor order. A tuple uses the same layout rules with a
fixed array of field descriptors.

Fields can contain supported ABI values, including buffers and nested
sequences. Use `$nullable` around the element shape to allow null
records or tuples. Each element carries its own presence flag.

The generated sequence release function frees the returned elements and
any owned fields they contain. If the sequence is inside a returned
aggregate or status, its [whole-result release function](native-export-release.md)
can free the entire result in one call.

Run `node custom-test/shared-library-buffers/run.js` to verify both
compiler modes and the native round trip for nullable records with nested
tuple and buffer fields.
