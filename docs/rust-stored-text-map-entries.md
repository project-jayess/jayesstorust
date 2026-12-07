# Borrowed native text buffers in Rust maps

Jayess dictionaries can pass keys and values to Rust `BTreeMap` and
`HashMap` as `&CStr`, `&CString`, `&OsString`, and `&PathBuf`.
An `Option` around the value maps to a nullable Jayess string. A
present null value stays distinct from a missing key.

The compiler prepares the backing buffers before building the Rust
map. Each key stays paired with its original value while these
buffers are constructed. The Rust map borrows the prepared entries
through the call and conversion of the result. A map can mix keys
and values borrowed directly from Jayess strings with references to
temporary buffers.

This works for shared or optional map parameters and for sequences
of maps with nullable rows. Returned text is copied and checked for
UTF-8. An embedded NUL in a C string key or value raises a catchable
error before the Rust function runs.

Run `node custom-test/rust-c-string-interop/run-maps.js` to compare
transpile-only and native-build output and run the executable. The
probe checks copied results, paired keys and values, nullable rows,
and the NUL diagnostic. It prints `42`.
