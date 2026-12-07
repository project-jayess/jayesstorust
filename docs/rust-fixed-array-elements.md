# Fixed Rust arrays of structured values

Rust fixed arrays can contain supported tuple and optional elements.
For example, `[Option<(i16, [u8; 2])>; 2]` maps to a two-slot Jayess
array whose slots contain either `null` or a number and byte-buffer pair.
Shared array parameters borrow converted storage for the call. Returned
byte buffers are copied into Jayess.

Fixed arrays also support [boxed, shared, and copy-on-write elements](rust-fixed-array-wrappers.md).

Fixed aggregate arguments require the expected type in each slot.
An optional slot can be supplied by a function whose result type already
includes both the present value and `null`. Integer ranges and fixed
byte-buffer lengths are checked when converting the input.

The compiler bounds the positional layout expansion for nested arrays and
tuples. Rust byte arrays still use the separate byte-buffer conversion.

Fixed array lengths and concrete array-iterator lengths accept Rust
integer literals in decimal, binary, octal, or hexadecimal. Digit
separators and an optional `usize` suffix are supported. The compiler
uses the numeric length for shape checks and byte-length diagnostics.

Fixed arrays also accept literal arithmetic with parentheses and
`+`, `-`, `*`, `/`, or `%`. The compiler applies Rust's integer
precedence and requires each intermediate result to fit an unsigned
32-bit value. Fixed array lengths can also reference unconditional
crate-root `usize` constants defined in the scanned library source.
Those constants can reference one another using a bare name or
`crate::NAME`. Division by zero, cyclic constants, conditional
declarations, and function calls are outside this subset.

Run `node custom-test/rust-fixed-arrays/run.js` to verify both compiler
modes and exercise the round trip.
