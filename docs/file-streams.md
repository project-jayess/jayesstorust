# Synchronous file streams

Import these operations from `jayess:stream`.

- `openReadSync(path)` opens an existing file for binary reading.
- `openWriteSync(path)` creates a file or truncates an existing one.
- `readChunkSync(reader, size)` reads up to the requested number of bytes and advances the cursor. Size must be a positive whole number, and an empty byte buffer indicates end of file. This operation also accepts [subprocess readers](subprocess-streams.md).
- `writeChunkSync(writer, bytes)` writes a complete byte buffer at the current position and returns `null`.
- `closeSync(stream)` closes a file reader or writer. All aliases share one cursor and close state. Repeated close and operations on a closed handle throw catchable strings, as do runtime I/O failures.
- `pipeSync(reader, writer, chunkSize)` copies bytes from the current read cursor to the current write cursor and returns `null`. It accepts file and subprocess readers and leaves both handles open. For regular files, it copies up to the source's length when piping begins. Subprocess output is copied until end of stream.

For use with `await`, see [stream tasks](async-streams.md).
Use [stream collection](stream-collection.md) to read complete bytes or UTF-8 text with an optional byte limit.
Use [text stream helpers](stream-text.md) to write UTF-8 text or validate it during piping.
Use [chunk iterators](stream-chunks.md) to consume a bounded number of byte chunks lazily.
Use [tee and batch piping](stream-pipe-batch.md) to copy to two destinations or process a list of stream pairs.
Use [cancellable piping](stream-cancellation.md) to stop a copy with a shared token.
Use [streaming file copies](stream-copy.md) to copy between paths and close both files automatically.

Use `isFileReader(value)` and `isFileWriter(value)` to narrow values retrieved from [maps and sets](collection-handle-identity.md#file-streams).

Run `node custom-test/file-streams/run.js` to verify binary input and output, truncation, aliasing, and end-of-file handling. The probe generates a source-only project, compiles and runs in a scratch directory, and copies the executable into its `dist` directory.

Run `node custom-test/stream-pipe/run.js` to verify piping from both reader types and preserving binary data and cursor positions.
