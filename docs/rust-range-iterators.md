# Rust range iterators

Jayess imports concrete `Range<T>`, `RangeInclusive<T>`, and
`RangeFrom<T>` returns from `std::ops` or `core::ops` when `T` is a
primitive Rust integer or `char`. They also work inside supported
iterator adapters such as `Take<RangeFrom<i16>>`.

For example, a crate can return `std::ops::Range<i16>` from
`19..21`. Each Jayess pull converts one item, so the caller receives
`19`, then `20`. An inclusive range also yields its upper endpoint.
Character items become one-scalar strings. Wide integer items use
the regular Jayess safe-integer check when pulled.
[Rust Range iterator](https://doc.rust-lang.org/std/ops/struct.Range.html)

Aliases share the same cursor across `next` and `for...of`. A
`RangeFrom` has no upper bound. Use an adapter such as `Take` when
the caller should receive a limited number of values. Rust's
overflow behavior still applies. [Rust RangeFrom](https://doc.rust-lang.org/std/ops/struct.RangeFrom.html)

Run `node custom-test/rust-iterator-handles/run-ranges.js` to compare
transpile-only and native-build output and execute the probe. It
checks shared cursor state, inclusive characters, bounded pulls,
and wide integer validation. The executable prints `42`.
