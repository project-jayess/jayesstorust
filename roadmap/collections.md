# Collection helpers

The Rust backend exposes collection operations as module helpers for [fixed aggregates](../docs/aggregates.md), [resizable arrays](../docs/resizable-arrays.md), immutable sequences, and [mutable objects](../docs/mutable-objects.md).

## Arrays

- [Array searches](../docs/array-search.md) use exact equality, and [array copies](../docs/array-copies.md) provide slices, concatenation, and reversal.
- [Array callbacks](../docs/array-callbacks.md) provide `map`, `filter`, `reduce`, `find`, `findIndex`, `some`, and `every`. Iteration takes a shallow snapshot, and the callback can receive the original collection.
- [Joining and sorting](../docs/array-ordering.md) use scalar text for formatting and default ordering. A typed comparator can order other element types.

## Objects

- The shipped [enumeration helpers](../docs/object-enumeration.md) snapshot present fields in sorted key order.
- [`fromEntries` and `assign`](../docs/object-updates.md) construct objects from string-keyed pairs and copy compatible public fields. Future class private data stays outside enumeration and copying.
