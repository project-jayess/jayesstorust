# Rust unit values in arrays and collections

Rust `()` converts to Jayess `null`. This applies to entries in fixed-size
arrays, vectors, slices, and supported Rust collections. Arrays and
sequences preserve the number of entries. Rust sets deduplicate unit
values, so a nonempty unit set returns a sequence containing one `null`.

Pass `[null, null]` to a Rust `[(); 2]` parameter or to a Rust unit
sequence parameter. Borrowed slices use call-scoped storage, and returned
unit arrays and sequences are ordinary Jayess values. [Optional unit
values](rust-option-presence.md) use `null` for `None` and `[null]` for
`Some(())`. [Shared-library null layouts](native-export-unit.md)

Run `node custom-test/rust-unit/run.js` to verify the Rust sources in both
compiler modes and run the executable. It prints `42` and exits with status
`42`.
