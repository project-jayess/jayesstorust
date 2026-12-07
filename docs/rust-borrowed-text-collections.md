# Borrowed native text in Rust collections

Rust sets, heaps, linked lists, and deques can accept references to
native text buffers, including `&CStr`, `&CString`, `&OsString`, and
`&PathBuf`. Jayess passes these inputs as compatible string arrays
or sequences. An `Option` around a collection or item represents a
nullable Jayess value.

The compiler constructs the needed native buffers before borrowing
them into the collection. It keeps those buffers alive through the
call and conversion of the result. Returned text is copied into
Jayess. Rust retains its usual collection behavior, including
deduplication in sets and priority ordering in heaps.

Rust vectors, slices, and boxed slices can also contain these
collections. Each present row gets its own backing buffers.
Nullable rows and nullable elements stay distinct.

Run `node custom-test/rust-c-string-interop/run-collections.js`
to compare transpile-only and native-build output and run the
executable. It checks borrowed C string sets, heap order, and
nullable path deque rows, then prints `42`.
