# Rust reverse-order wrappers

Jayess maps Rust `Reverse<T>` to the Jayess type for its supported owned content. Signature discovery accepts `Reverse`, `std::cmp::Reverse`, and `core::cmp::Reverse`.

An argument is converted to the underlying Rust value and wrapped before the call. The native function keeps Rust's reverse-order behavior, such as when sorting a vector of wrapped tuples. Jayess unwraps the result and copies borrowed content using the ordinary conversion rules.

Supported options, tuples, and sequence entries retain their existing checks. Shared `&Reverse<T>` parameters use call-scoped storage. Static shared returns can be copied into Jayess. References stored inside the wrapper remain outside this interop surface.

Run `node custom-test/rust-reverse/run.js` to verify both compiler modes and exercise nullable values, borrowed tuples, and reverse sorting. The executable prints `42`.
