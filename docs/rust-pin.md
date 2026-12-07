# Rust pinned pointers

Jayess imports Rust crate functions that use `Pin<Box<T>>`, `Pin<Rc<T>>`,
or `Pin<Arc<T>>` for supported sized values. Signatures may use
`Pin`, `std::pin::Pin`, or `core::pin::Pin`.

An input is converted into new Rust storage and pinned there. A shared
parameter such as `&Pin<Box<T>>` borrows the temporary pointer for the
call. On return, Jayess reads and copies the pointee through a shared
reference without moving it. Byte buffers and fixed aggregate fields use
their ordinary ownership conversions.

Run `node custom-test/rust-pin/run.js` to verify both compiler modes and
exercise pinned boxes, reference-counted pointers, and independent byte
copies. The native executable prints `42`.
