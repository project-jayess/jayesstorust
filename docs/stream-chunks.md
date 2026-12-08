# Iterating over stream chunks

`chunksSync(reader, chunkSize, maxChunks)` from `jayess:stream` returns a
lazy iterator of byte buffers. Each pull reads up to `chunkSize` bytes.
The iterator stops when it reaches `maxChunks` or a read reaches EOF.

`chunks(reader, chunkSize, maxChunks)` yields one-shot read tasks. Pulling
the iterator creates a task. Consuming the task with `await` or `waitSync`
reads from the shared cursor. If several tasks are pending, they read in
the order they are consumed. The limit counts the tasks issued. A task
that reaches EOF returns an empty buffer and ends further task issuance.
Already issued tasks return empty buffers once EOF has been observed.

Both helpers accept file and subprocess output readers. The chunk size
must be a positive whole byte count in range. The chunk limit must be a
nonnegative safe integer below the platform's `usize::MAX`. A zero limit
produces an empty iterator. The reader stays open and shares its cursor
with direct read calls and other iterators over that reader.

Both kinds of chunk cursor can be returned as [generator completion values](generator-iterator-completion.md) and resumed through the returned handle.

```js
import { length } from "jayess:bytes";
import { chunks } from "jayess:stream";

async function countBytes(reader) {
  var total = 0;
  for (const task of chunks(reader, 8192, 128)) {
    const block = await task;
    total = total + length(block);
  }
  return total;
}
```

Run `node custom-test/stream-chunks/run.js` to compare transpile-only and
native output and test both iterator styles. The executable prints `42`
and is saved under the probe's `dist/` directory. Run it from a writable
directory.
