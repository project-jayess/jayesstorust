# Qualified Rust prelude types

Rust imports accept `Option`, `Box`, `Vec`, and `String` using their short
names or their corresponding standard-library paths. `Option` also accepts
`core::option::Option`. The other three accept their paths from `alloc` when
the Rust crate makes `alloc` available. Numeric primitives, `bool`, `char`,
and `str` can use `core::primitive` or `std::primitive`.

These paths work inside supported aliases and nested signatures. For
example, an argument of type `core::option::Option<alloc::vec::Vec<bool>>`
accepts null or a compatible boolean array in Jayess. The same ABI rules,
including borrow checks and numeric conversions, apply to both spellings.

Run `node custom-test/rust-boxed-values/run.js` to compare transpile-only
output with a native build and exercise these conversions. The compiled probe
prints `42` and is saved under `custom-test/rust-boxed-values/dist/`.
