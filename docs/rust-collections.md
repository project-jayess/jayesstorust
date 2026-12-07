# Rust deques, linked lists, and priority queues

Jayess sequences can cross a Rust crate boundary as `VecDeque<T>` or
`LinkedList<T>`. Conversion preserves iteration order and duplicate entries.
Elements use the compiler's checked conversions for supported owned sequence
types, including nullable elements. Shared collection parameters use
call-scoped storage, and shared results are copied into Jayess sequences.

Jayess sequences can also cross the boundary as `BinaryHeap<T>` for
supported ordered elements, such as integers, strings, and tuples of
ordered values. Returned heaps produce a sequence from highest to lowest
Rust priority and retain duplicate entries. For `BinaryHeap<Option<T>>`,
null entries sort after present values.

The ordered-element check also handles supported nested vectors, boxes, and
`Reverse<T>` wrappers. A heap of `Reverse<T>` returns the lowest underlying
value first, following Rust's reversed comparison.

These collections also support [borrowed text elements](rust-borrowed-collections.md).

Run `node custom-test/rust-collections/run.js` from the repository root to
build and run the native probe. It prints `42` after verifying collection
ordering and duplicates.
