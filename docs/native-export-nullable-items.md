# Nullable sequence entries in shared libraries

Use `{ $sequence: "number?" }` in `exportParameters` for a sequence of
nullable numbers. The same syntax accepts `boolean?`, `string?`, and
`bytes?`. Wrap the descriptor as `{ $nullable: { $sequence: "bytes?" } }`
when the whole sequence can also be null.

The generated C header describes both layouts. Each entry carries a
`present` flag, and a nullable sequence carries a separate flag for the
whole sequence. Callers set `present` to zero for null and a nonzero value
for a present entry. A present empty buffer has length zero.

Input descriptors borrow caller memory for the call. Release an owned
result with the generated `jayess_free_nullable_<type>_sequence` function.
For string and byte entries, that function releases each present buffer
along with the outer array. If the whole sequence is nullable, pass its
`value` to the release function only when the outer flag is set.

Run `node custom-test/shared-library-buffers/run.js` to build the library
and run the native caller. It prints `42` after checking the round trips.
