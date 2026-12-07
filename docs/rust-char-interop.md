# Rust character interop

An imported Rust `char` maps to a Jayess string. An input must contain exactly one Unicode scalar value. For example, `"é"` and `"😀"` each pass as one character. An empty string or a decomposed accent such as `"é"` throws a catchable string before the Rust function executes.

The same conversion applies inside supported options, tuples, fixed arrays, vectors, and slices. Returned characters become Jayess-owned strings.

Run `node custom-test/rust-char-interop/run.js` to verify supplementary Unicode characters, nullable elements, and invalid inputs.
