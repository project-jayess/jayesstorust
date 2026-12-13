# Iterator helpers and Rust ranges in the standalone compiler

`jayess:iter` supports numeric ranges, lazy chaining, consuming pulls,
bounded collection, and synchronous callback operations. These helpers
share cursor position with `for...of` and `jayess:iterator.next`.
[Iterator helper contracts](iter.md)

The standalone compiler discovers owned Rust `Range<T>`,
`RangeInclusive<T>`, and `RangeFrom<T>` returns for integer and `char`
elements. `Take`, `Skip`, `StepBy`, `Rev`, `Fuse`, and `Peekable` can wrap
supported range types. The Rust trait bounds apply to each adapter.
An optional result can return `null` or an iterator.

The cursor owns the Rust iterator and converts each element when pulled.
Ordinary iteration and `yield*` use that same position. Character items
become Jayess strings and wide integers use the safe-integer check.

Run `node custom-test/iter/run-standalone.js` and
`node custom-test/iter-callbacks/run-standalone.js` to exercise the helpers.
Run `node custom-test/rust-iterator-handles/run-standalone.js` to verify
native discovery, delegation, sharing through aliases, and range checks.
