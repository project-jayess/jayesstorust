# Borrowed Rust results

Rust crate functions can return shared references to `Result<T, E>`,
including the `std::result::Result`, `core::result::Result`, and
`std::io::Result` spellings. Owned results also accept the qualified names.

A borrowed `Ok` value is converted while its Rust owner is alive. Jayess
gets a copy of supported strings, byte buffers, and aggregate fields. An
`Err` becomes a catchable exception with the Rust error's display text.
Borrowed results require a success type that can be converted without taking
ownership, so a borrowed result cannot hand off a Rust iterator.

Supported errors include string values, standard numeric and boolean parse
errors, integer conversion errors, UTF decoding errors, and I/O and
formatting errors. Boxed `std::error::Error` and `core::error::Error` trait
objects can include `Send`, `Sync`, and `'static` bounds in any order.
`std::fmt::Result` and `core::fmt::Result` return Jayess `null` when
formatting succeeds.

See [shared and borrowed Rust errors](rust-shared-errors.md) for additional
error types and wrappers.

Run `node custom-test/rust-recoverable-errors/run.js` to verify both
compiler modes and run the native probe. It checks that mutating a returned
Jayess byte buffer leaves the Rust value intact. It also exercises numeric
parse and formatting errors.
