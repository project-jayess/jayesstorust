# Sequences of borrowed native text buffers

Rust vectors, slices, and boxed slices can contain `&CStr`,
`&CString`, `&OsString`, or `&PathBuf`. Jayess accepts compatible
arrays and string sequences. One `Option` around an element maps
to a nullable string, and the outer sequence can also be optional.

The generated wrapper constructs the owned Rust buffers first.
It then builds the sequence of references from those buffers so
the Rust call and result conversion can use them safely. For
`&CStr` and `&CString`, embedded NUL bytes raise a catchable
string before calling Rust. Returned text is copied into Jayess
and checked for valid UTF-8.

This conversion supports borrowed strings as direct sequence
elements. [Rust collections](rust-borrowed-text-collections.md) can
also borrow from backing buffers, including as elements of a vector
or slice. Static input borrows remain unsupported.

Run `node custom-test/rust-c-string-interop/run-borrowed.js` to compare
transpile-only and native-build output and run the executable. It
checks nullable C strings, borrowed OS strings and path buffers,
and the NUL diagnostic. The executable prints `42`.
