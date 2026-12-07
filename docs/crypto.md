# Native cryptographic helpers

`jayess:crypto` returns byte buffers. It uses the pinned `ring` dependency declared by the generated Cargo project. Use `transpileFile()` to write Rust and the manifest without compiling, or `compileFile()` to build the executable.

- `hmacSha256(key, bytes)` and `hmacSha512(key, bytes)` return authentication tags. `hmacSha1` provides legacy compatibility. [Rust HMAC API](https://docs.rs/ring/0.17.14/ring/hmac/index.html)
- `hkdfSha256(key, salt, info, length)` derives 0 through 8,160 bytes. The first three arguments are byte buffers. An empty salt is treated as 32 zero bytes. [RFC 5869](https://www.rfc-editor.org/rfc/rfc5869.html)
- `randomBytes(count)` returns bytes from the host’s cryptographic random source. The count must be a non-negative whole number. Allocation and random-source failures raise catchable exceptions. [Rust random API](https://docs.rs/ring/0.17.14/ring/rand/index.html)

See [hashing](hash.md) for digests, [hash handles](crypto-hash-handles.md) for incremental input, and [PEM containers](crypto-pem.md) for Base64 decoding and fingerprints. Run `node custom-test/crypto/run.js` to build and run the probe. The executable under `custom-test/crypto/dist/` prints `42` on success.
