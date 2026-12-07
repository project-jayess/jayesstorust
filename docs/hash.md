# Hashing bytes, text, files, and streams

`jayess:crypto` provides `sha1(bytes)`, `sha256(bytes)`, and `sha512(bytes)`, which return raw digest bytes. SHA-1 is available for legacy compatibility. Use SHA-256 or SHA-512 for new security-sensitive applications. [Rust digest API](https://docs.rs/ring/0.17.14/ring/digest/index.html)

`jayess:hash` returns lowercase hexadecimal digests. Use `sha1Bytes`, `sha256Bytes`, `sha1Text`, or `sha256Text` for in-memory values. The text helpers hash UTF-8 bytes.

`sha1FileSync` and `sha256FileSync` hash file bytes. `sha256TextFileSync` first validates that the file contains UTF-8. The corresponding forms without the `Sync` suffix return tasks and read the file when consumed.

`streamSha1(stream, chunkSize)` and `streamSha256(stream, chunkSize)` return tasks that read from the current position to EOF. Use a positive whole chunk size. Reads are capped at 64 KiB, and the caller retains the stream handle.

Use `transpileFile()` to generate the Cargo project without compiling, or `compileFile()` to build it. Run `node custom-test/hash/run.js` to compare both modes and build the native probe. Run the resulting executable from the repository root so it can find its fixture.
