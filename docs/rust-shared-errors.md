# Shared and borrowed Rust errors

Jayess can call Rust functions returning `Result<T, E>` when `T` has a
supported return conversion and `E` is a supported display error. On
success, Jayess receives the converted value. On failure, a Jayess `catch`
block receives the string produced by Rust's `Display` implementation.

Supported forms include `Box`, `Rc`, and `Arc` around concrete standard
errors or `dyn std::error::Error` and `dyn core::error::Error` trait objects.
Shared references to concrete errors and these trait objects can use an
elided lifetime or `'static`. Trait objects accept optional `Send`, `Sync`,
and `'static` bounds. Parentheses group a borrowed trait object with
multiple bounds, as in `&'static (dyn std::error::Error + Sync)`.

Supported concrete errors include `std::ffi::NulError`,
`std::path::StripPrefixError`, and the standard errors for environment
variables, native string conversion, and system time. Signature discovery
checks supported error types and wrappers before generating Rust.

Run `node custom-test/rust-recoverable-errors/run-shared.js` from the
repository root. It verifies transpile-only output, compiles the same Rust,
and runs the executable. The executable prints `42` and exits with status
`42` when all checks pass. The runner copies it to
`custom-test/rust-recoverable-errors/dist/`.
