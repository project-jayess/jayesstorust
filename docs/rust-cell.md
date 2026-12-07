# Rust copyable cells

Jayess imports Rust crate functions that use `Cell<T>` around supported
copyable values. These include numbers, booleans, characters, optional
values, and fixed aggregates of copyable values. Signature discovery accepts
`Cell`, `std::cell::Cell`, and `core::cell::Cell`.

Arguments create a cell around the converted input. A shared parameter
borrows that temporary cell for the duration of the call. Rust can change
its contents and return the updated value.

An owned result consumes the cell. A borrowed result, including one returned
through `Rc`, reads a copy of its contents. A stored `Option::None`
converts to Jayess `null`.

Run `node custom-test/rust-cell/run.js` to check both compiler modes.
The executable prints `42` on success.
