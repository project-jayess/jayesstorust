# Subprocess output streams

Open a reader with `stdout(handle)` or `stderr(handle)` from `jayess:subprocess` before joining the process. Call `readChunkSync(reader, size)` from `jayess:stream` to read up to a positive whole number of bytes. The call waits for data or end of stream and returns an empty byte buffer at end of stream. A chunk can end within a UTF-8 character, so assemble chunks before decoding text.

Each call to open a reader starts at the beginning of its output. Aliases of the same reader share a cursor. Open readers can continue reading after `join`, and reads leave the complete captured output available to the completion record. This preserves the existing UTF-8 validation in `join` and keeps captured output in memory.

Run `node custom-test/subprocess-streams/run.js` to verify live output, independent readers, and reads after join. The probe checks transpile-only output and places the native executable in its `dist` directory.

See [subprocess handles in collections](collection-handle-identity.md#subprocess-handles) for retaining and narrowing readers in maps and sets.
