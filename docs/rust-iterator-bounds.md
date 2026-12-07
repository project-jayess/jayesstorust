# Rust iterator signatures

Jayess imports owned Rust iterators returned as boxed trait objects or
opaque `impl` types. Signature discovery accepts `Iterator`,
`DoubleEndedIterator`, `ExactSizeIterator`, and `FusedIterator` with a
supported `Item` type. Use the short trait names or the `std::iter` and
`core::iter` paths.

Signatures can include `Send` and `Sync`. Opaque returns require an
explicit `'static` bound so Jayess can retain the iterator after the call.
Jayess exposes forward iteration through `for...of`, `yield*`, and
`jayess:iterator.next`. Each pull advances the same cursor shared by aliases.

Functions may also return qualified concrete iterator types. Supported
types include `IntoIter` from vectors, arrays, options, and results, and
`Once<T>` and `Empty<T>` from the standard iterator module. A concrete
array iterator signature uses a literal length. Concrete iterators follow
the same item conversion and shared-cursor rules.

[Rust range iterators](rust-range-iterators.md) also work for integer
and character items.

Qualified concrete iterator adapters can nest. `Take`, `Skip`, `StepBy`,
`Rev`, `Fuse`, and `Peekable` preserve the underlying item type. `Chain`
requires matching Rust item types, `Zip` yields pairs, and `Enumerate`
yields a zero-based index and item.

[Function-pointer adapters](rust-iterator-callbacks.md) such as `Map`,
`Filter`, and `FilterMap` derive their item type from the callback signature.
[Flattening adapters](rust-flatten-iterators.md) derive their item type
from each row's iterator.

Concrete Rust iterators over static data also work. These include
`slice::Iter<'static, T>` and string iterators such as `Lines<'static>`
and `CharIndices<'static>`. `Cloned` converts referenced items to owned
items, and `Copied` does the same for supported copyable types. The static
lifetime lets the iterator remain valid after the native call returns.

[Rust path iterators](rust-path-iterators.md) can also traverse static data.

Owned iterators from Rust maps, sets, heaps, deques, and linked lists can
also cross the boundary. Map entry iterators yield key/value pairs.
`IntoKeys` and `IntoValues` yield only the projected item. Jayess preserves
the Rust iterator's traversal order. Use a Rust `BTreeMap` when the caller
needs sorted key order.

[Borrowed iterators over static collections](rust-static-collection-iterators.md)
also work and copy each item when it is pulled.

Run `node custom-test/rust-iterator-handles/run-collections.js` to verify
map entries and a deque iterator wrapped in `Take`.

Run `node custom-test/rust-iterator-handles/run.js` to verify both compiler
modes and exercise qualified traits, bounds, and lazy iteration.
