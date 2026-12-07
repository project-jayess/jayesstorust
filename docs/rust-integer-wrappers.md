# Rust wrapping and saturating integers

Jayess maps Rust `Wrapping<T>` and `Saturating<T>` to numbers when `T` is a supported integer. Signature discovery accepts the short names and the `std::num` and `core::num` paths.

The compiler checks the underlying integer range and integrality before constructing a wrapper. Rust then performs wrapping or saturating arithmetic within the native function. Returned values are unwrapped and checked against the Jayess safe-integer range where applicable.

Wrappers also work inside supported tuples, arrays, options, and sequences. An optional wrapper maps to a nullable number, and sequences use the same checks on each element.

Run `node custom-test/rust-integer-wrappers/run.js` to compare both compiler modes and verify native overflow behavior, nullable elements, and range errors. The executable prints `42`.
