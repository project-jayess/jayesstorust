# Maps

`jayess:collections/map` provides mutable maps with numbers, strings, booleans, null, byte buffers, and parsed JSON as keys and values. Scalar keys use equality without coercion. Byte buffers and parsed JSON use handle identity, so independently created values with identical contents are distinct keys. Changing a buffer's contents does not change its key identity. The generated Rust requires no external crates.

`create()` creates an empty map. `set(map, key, value)` inserts or replaces an entry and returns the same handle. Replacing an entry keeps its original insertion position. `get(map, key)` returns the value or null for a missing key. Use `has(map, key)` to distinguish an absent key from a stored null. `deleteKey` reports whether it removed an entry. `size`, `clear`, and `isMap` report the entry count, clear the map, and identify map handles.

`keys(map)`, `values(map)`, and `entries(map)` return insertion-ordered snapshots. `fromEntries` creates a map from two-item arrays. `setAll` inserts or replaces pairs on an existing map, and `deleteAll` removes the supplied keys. The bulk mutation helpers return the original handle.

Lookups and snapshots retain the stored byte-buffer handles. Use `bytes.isBytes(value)` to narrow a result before calling byte operations.

Use `json.isJsonValue(value)` to narrow parsed JSON retrieved from a map before using the JSON accessors. Maps also accept native handles such as timer tokens and filesystem watchers as keys and values. [Collection handle identity](collection-handle-identity.md)

Maps accept inline scene markup as keys and values. [Markup comparisons and narrowing](collections-markup.md)

Maps also accept mutable dictionaries of strings, numbers, or booleans and resizable numeric arrays. [Mutable collection values](collections-mutable-values.md)

Maps accept immutable sequences of strings, numbers, or booleans. [Sequence identity and narrowing](collections-sequences.md)

Run `node custom-test/collections-map/run.js` to compare the compiler modes and build the native probe. Its executable prints `42`.

Run `node custom-test/collections-map-identity/run.js` for the byte-buffer identity probe.

Run `node custom-test/collections-json-identity/run.js` for parsed JSON identity across maps and sets.
