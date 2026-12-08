# Piping to multiple destinations and in batches

Import these helpers from `jayess:stream`. The reader can be a file or a
subprocess output stream. Each writer must be a file writer. Both helpers
take a positive whole chunk size in bytes and leave the handles open.

| Synchronous | Task | Behavior |
| --- | --- | --- |
| `teeSync(reader, first, second, chunkSize)` | `tee(reader, first, second, chunkSize)` | Read each chunk once and write it to `first`, then `second` |
| `pipeAllSync(pairs, chunkSize)` | `pipeAll(pairs, chunkSize)` | Complete each `{ read, write }` pair in input order |

`tee` checks both destinations before reading. Aliases share their cursor,
so passing the same writer twice writes each chunk twice. `pipeAll`
accepts a fixed array or immutable sequence. Each pair starts at its
reader's current cursor. Regular file lengths are checked when the pair
starts, so a later pair can read a file written by an earlier pair.

Task variants begin copying when consumed. `pipeAll` captures the pair
handles when the task is created. Reads, writes, and closes through aliases
still affect those same handles. An I/O error stops the operation and
can leave bytes already written in the destinations.

```js
import { pipeAll } from "jayess:stream";

async function transfer(firstReader, firstWriter, nextReader, nextWriter) {
  await pipeAll([
    { read: firstReader, write: firstWriter },
    { read: nextReader, write: nextWriter },
  ], 8192);
}
```

Run `node custom-test/stream-pipe-batch/run.js` to compare both compiler
modes and verify fan-out and ordered batches. The executable prints `42`
and is saved under the probe's `dist/` directory. Run it from a writable
directory.
