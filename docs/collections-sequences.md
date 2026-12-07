# Immutable sequences in maps and sets

Immutable sequences of strings, numbers, booleans, or byte buffers can be map keys, map values, and set members. Entries in any of these sequence types can be nullable. Collections compare sequences by identity. Two calls to `array.snapshot` produce distinct handles, even when the source elements match.

Use `array.isSequence(value, example)` to narrow a retrieved value to the example's inferred sequence type. For a numeric example, use `array.snapshot(array.mutable([0]))`. The example's length and values can differ, and it is evaluated as an ordinary argument. Once narrowed, iterate through the result with `for...of`.

Run `node custom-test/collections-sequences/run.js` to verify both compiler modes. The compiled probe prints `42` after reading a stored snapshot and checking that a later append to the source array leaves the snapshot unchanged.

Run `node custom-test/collections-nullable-sequences/run.js` to verify byte buffers and null entries. Its sequence type guard distinguishes a snapshot of `[buffer, null]` from one of `[buffer]`. A snapshot retains the byte-buffer handles, so mutating a buffer through another alias remains visible through the snapshot.

[Sequences of shared data](collection-data-containers.md) also support markup, parsed JSON, validation schemas, UTC dates, and compiled regular expressions.
