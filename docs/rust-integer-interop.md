# Rust integer interop

Rust `i8`, `u8`, `i16`, `u16`, `i32`, and `u32` map to Jayess numbers. Jayess represents every value of these Rust types exactly. Before entering the Rust function, the generated code checks that each input is a whole number within the Rust type's range. Fractions, NaN, infinities, and out-of-range values throw a catchable string.

Rust `i64`, `u64`, `i128`, `u128`, `isize`, and `usize` also map to Jayess numbers. Inputs must fit both the Rust type's range on the build target and the Jayess safe integer range of −9,007,199,254,740,991 through 9,007,199,254,740,991. Results are checked before conversion to a Jayess number, so a Rust value outside that range throws a catchable string.

These integer scalars also work in supported tuples, options, boxed values, and fixed arrays. Fixed `u8` arrays retain their [byte handle representation](native-interop.md#fixed-size-rust-arrays).

Run `node custom-test/rust-integer-interop/run.js` to verify signed and unsigned limits, nullable inputs, borrowed fixed arrays, and range errors. The probe compares transpile-only output with the native build and saves the executable in its `dist` directory.

Run `node custom-test/rust-wide-integers/run.js` to verify safe-integer boundaries, pointer-sized values, and rejected inputs and results.

Run `node custom-test/rust-128-bit-interop/run.js` to verify signed and unsigned 128-bit calls, nullable sequence elements, and rejection of results at the Rust type limits.

## Integer sequences

Rust vectors, borrowed slices, and boxed slices of supported integers map to Jayess sequences of numbers. Each element follows the scalar range rules, including safe-integer checks for wide results. An element of type `Option<T>` maps to a nullable number. Pass a compatible fixed array, resizable array, or sequence. Plain `u8` vectors and slices use byte handles, while sequences of `Option<u8>` use nullable numbers.

Run `node custom-test/rust-integer-sequences/run.js` to verify sequence ownership, nullable elements, and failures on out-of-range elements.
