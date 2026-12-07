# Stream tasks

`jayess:stream` exposes `openRead`, `openWrite`, `readChunk`, `writeChunk`, `pipe`, and `close`. Each takes the same arguments as its [synchronous counterpart](file-streams.md) and returns a typed task. `readChunk` and `pipe` accept file readers and [subprocess output readers](subprocess-streams.md).

Arguments are evaluated when the task is created. The I/O runs on the consuming thread when an async body calls `await` or a synchronous body calls `waitSync` from `jayess:async`. Tasks using aliases share the same cursor, so reads advance it in the order the tasks are consumed. A read returns an empty byte buffer at end of stream, and I/O errors surface where the task is consumed.

[Stream collection tasks](stream-collection.md) can read the remaining bytes or UTF-8 text, including with a byte limit.

Run `node custom-test/async-streams/run.js` to verify deferred file I/O, subprocess output, and piping. The probe prints `42` and saves the executable in `custom-test/async-streams/dist/`. Run the executable from a writable directory.
