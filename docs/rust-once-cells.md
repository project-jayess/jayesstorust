# Rust once-initialized cells

Jayess imports Rust crate functions that accept and return `OnceCell<T>`
or `OnceLock<T>` around supported owned values. Signature discovery accepts
the short names and the standard paths, including `core::cell::OnceCell`.

Arguments initialize a Rust cell from the converted Jayess value. Shared
parameters borrow that cell for the call. Owned results consume the cell,
while shared results copy the contents after a nonblocking read.

An uninitialized returned cell raises a catchable Jayess exception. An
initialized cell containing `Option::None` converts to Jayess `null`.

Run `node custom-test/rust-once-cells/run.js` to check both compiler modes.
The executable prints `42` on success.
