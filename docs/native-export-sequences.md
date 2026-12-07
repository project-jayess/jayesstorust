# Numeric and boolean sequences in shared libraries

Use `{ $sequence: "number" }` or `{ $sequence: "boolean" }` in `exportParameters` to accept an immutable Jayess sequence from a native caller. Wrap the descriptor in `{ $nullable: ... }` for an optional sequence. The compiler also supports inferred sequence returns and sequence fields inside fixed aggregates.

An input view has a read-only data pointer and a length measured in elements. Numbers use C `double`. Booleans use `uint8_t`, with zero indicating false and nonzero indicating true. Keep input storage readable and correctly aligned during the call. Jayess copies the input. A null pointer or zero length represents an empty sequence.

Returns carry an owned pointer and element count. Boolean outputs use exactly zero or one. Release each returned allocation once through the same library's generated `jayess_free_number_sequence` or `jayess_free_boolean_sequence`, passing the returned record unchanged. Optional results use a separate presence flag. An empty result has zero length and a null pointer.

Run `node custom-test/shared-library-buffers/run.js` to build a native host and the generated library. The host prints `42` after checking copied ownership, nullable sequences, and boolean conversion. The host executable, library, and C header are copied to `custom-test/shared-library-buffers/dist`.

See [string and byte sequences](native-export-buffer-sequences.md) for sequences whose entries have their own byte lengths and allocations.
