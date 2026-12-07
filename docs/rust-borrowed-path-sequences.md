# Borrowed Rust paths in sequences and collections

Jayess string sequences and compatible arrays can supply Rust
`Vec<&Path>`, `&[&Path]`, and boxed slices of borrowed paths. The same
conversion works for borrowed path elements in Rust sets, heaps, linked
lists, and deques. One level of `Option` on the elements represents
nullable Jayess strings.

When a Rust vector or slice contains collections such as
`BTreeSet<&Path>`, Jayess passes each row as a separate collection.
The resulting Rust paths borrow from the original Jayess strings
through the call and result conversion. Returned paths are copied
into Jayess strings, including static paths. Rust collection equality
and ordering apply before that copy.

For example, a Rust function can reverse the order of an optional
slice of nullable paths. Jayess can pass `["é", null, "./終"]`.
If Rust returns the reversed values, Jayess receives `"./終"`,
`null`, and `"é"` with their original spelling.

Run `node custom-test/rust-path-interop/run-borrowed.js` to compare both
compiler modes and run the executable. It prints `42` after checking
nullable paths, nested set deduplication, and static results.
