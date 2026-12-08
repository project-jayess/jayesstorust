# Cancellable stream piping

Use `pipeWithCancellation(reader, writer, chunkSize, token)` from
`jayess:stream` to copy bytes with a [shared cancellation token](async-cancellation.md).
Use `pipeWithCancellationSync` to run the same copy directly. Both accept
a file or subprocess output reader and a file writer.

The task starts I/O when consumed. An already cancelled token causes the
pipe to throw the recorded reason before reading or writing. A native
worker can cancel while the pipe is running. File transfers check the
token between chunks. A blocking file operation finishes before the next
check. While subprocess output is idle, the pipe checks the token during
short waits for data.

The pipe writes a chunk it has already read before checking again. Bytes
already written stay in the destination. After cancellation, both handles
remain open at their current cursors, and the caller still owns the child
process lifecycle.

```js
import { pipeWithCancellation } from "jayess:stream";

async function copy(reader, writer, token) {
  await pipeWithCancellation(reader, writer, 8192, token);
}
```

Run `node custom-test/stream-cancellation/run.js` to compare both compiler
modes and verify cancellation before I/O and while a child pauses its
output. The probe resumes reading the same child after cancellation,
prints `42`, and saves the executable under `dist/`. Run it from a writable
directory.
