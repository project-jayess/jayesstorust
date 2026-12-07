# Incremental hash handles

`createHash(algorithm)` accepts `"sha256"`, `"sha512"`, or the legacy `"sha1"`. An unsupported algorithm raises a catchable exception.

`updateHash(handle, bytes)` appends a byte buffer and returns the same handle. Aliases share a single digest state. The handle keeps the incremental digest state in memory, so callers can release each input buffer after updating it.

`digestHash(handle)` returns raw digest bytes for the current input. It snapshots the state, so callers can take multiple digests and continue updating the same handle. Use [hex encoding](encoding.md) for text output.

Run `node custom-test/crypto-hash-handle/run.js` to compare compiler modes and build the native probe. The executable under `custom-test/crypto-hash-handle/dist/` prints `42`.
