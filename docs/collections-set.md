# Sets

`jayess:collections/set` provides mutable sets of numbers, strings, booleans, null, byte buffers, and parsed JSON values. Scalars use equality without coercion. Byte buffers and parsed JSON use handle identity, so independently created values with the same contents can both belong to a set. The generated Rust needs no external crates.

`create()` makes an empty set. `fromValues(array)` builds a set from an array and removes duplicates. `add(set, value)` and `clear(set)` return the original handle. `has(set, value)` checks membership, `deleteValue(set, value)` reports whether a member was removed, and `size(set)` returns the count. `isSet(value)` identifies set handles.

`values(set)` and `entries(set)` return insertion-ordered snapshots. Each entry is a two-item pair containing the member twice. `union(left, right)`, `intersection(left, right)`, and `difference(left, right)` produce new sets. Operations keep the left-side order, and union appends new right-side members in their original order.

Snapshots retain byte-buffer handles. Mutations to a retained buffer are visible through that buffer in the snapshot. Use `bytes.isBytes(value)` to narrow a member before passing it to byte operations. Sets also accept native handles such as timer tokens and filesystem watchers. [Collection handle identity](collection-handle-identity.md)

Sets accept inline scene markup as members. [Markup comparisons and narrowing](collections-markup.md)

Sets also accept mutable dictionaries of strings, numbers, or booleans and resizable numeric arrays. [Mutable collection values](collections-mutable-values.md)

Sets accept immutable sequences of strings, numbers, or booleans. [Sequence identity and narrowing](collections-sequences.md)

Run `node custom-test/collections-set/run.js` to compare compiler modes and build the native probe. Its executable prints `42`.

Run `node custom-test/collections-set-identity/run.js` for the byte-buffer identity probe.
