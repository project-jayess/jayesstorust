# Borrowed Rust boxes

Jayess can call Rust crate functions that use `&Box<T>` around supported
values. Arguments create a temporary Rust box and borrow it for the call.
A returned reference is read while its owner is alive. Jayess receives
the converted contents, including independent copies of returned buffers.

The same conversion handles `&Box<str>`, boxed slices, and sized content
such as `&Box<Option<i16>>`. An empty option becomes Jayess `null`.
Returned references may be static. A borrowed box containing a Rust
iterator cannot transfer ownership of the iterator to Jayess.

Run `node custom-test/rust-boxed-values/run.js` to verify both compiler
modes and exercise borrowed options and boxed slices of fixed byte arrays.
