# String and byte sequences in shared libraries

Use `{ $sequence: "string" }` or `{ $sequence: "bytes" }` in `exportParameters`. Wrap the descriptor in `{ $nullable: ... }` to accept an optional sequence. Jayess also supports inferred returns of these sequence types.

An input sequence view points to an array of [buffer views](native-export-buffers.md). The outer length counts entries. Each entry has its own byte length. Keep both the view array and its pointed-to bytes readable during the call. Jayess copies all entries. String entries decode as UTF-8 with replacement for malformed input, and bytes entries preserve the raw data.

A returned sequence owns its array and every returned buffer in that array. Release a string sequence with `jayess_free_string_sequence` or a byte sequence with `jayess_free_bytes_sequence`. Each release frees the outer array and its entries in one call. Never release the entries individually. Field lengths remain byte counts, and an optional sequence has its own presence flag.

Run `node custom-test/shared-library-buffers/run.js` to verify UTF-8 and binary sequences, empty entries, and nullable results. The probe prints `42` and saves the host, library, and C header under `custom-test/shared-library-buffers/dist`.
