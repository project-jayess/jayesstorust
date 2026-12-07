# Rust nonzero integers

Jayess maps Rust `NonZero<T>` and aliases such as `NonZeroI16` and `NonZeroUsize` to numbers. Imports accept the short names and the `std::num` and `core::num` paths.

Arguments must satisfy the ordinary integer conversion for the underlying Rust type. Zero raises a catchable exception after that range and integrality check. Results use the same safe-integer checks as ordinary Rust integers.

These checks also apply through supported references, options, tuples, fixed arrays, and sequences. An optional nonzero integer maps to a nullable number. Pass `null` for an absent value.

Run `node custom-test/rust-nonzero/run.js` to compare both compiler modes and verify valid inputs, rejected zeroes, and range checks. The executable prints `42`.
