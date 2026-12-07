# Rust ordered and hash sets

Jayess maps Rust `BTreeSet<T>` and `HashSet<T>` to immutable sequences. Arguments can use compatible fixed arrays, resizable arrays, or immutable sequences. Rust applies its set equality rules and removes duplicate entries.

Returned elements are copied into Jayess and arrive in Rust's ascending order for `T`. A `BTreeSet` already iterates in that order. A `HashSet` is sorted during conversion, including when returned by shared reference.

Supported elements include owned strings, characters, booleans, integers, and compatible options, tuples, and fixed arrays made from those types. Sets also accept [borrowed text and optional borrowed text](rust-borrowed-collections.md). Integer conversion keeps the ordinary range checks.

Sets also accept `Cow` values for strings and compatible ordered slices.
Rust compares their contents for deduplication and ordering. Jayess copies
the returned contents regardless of whether Rust borrowed or owned them.

Sets and heaps also accept `Rc<T>` or `Arc<T>` when the pointed-to value
supports the collection's comparisons. For example, a Rust
`HashSet<Arc<[u8]>>` deduplicates buffers by byte content. Returned byte
buffers are independent Jayess copies. Run
`node custom-test/rust-sets/run-shared.js` to verify shared text and byte
elements.

Run `node custom-test/rust-sets/run.js` to verify both compiler modes, deduplication, UTF-8 strings, nullable elements, and nested set conversions. The executable prints `42`.
