# Bounded text and line reads

`jayess:stream` reads from the current cursor of a file or subprocess output
reader. Aliases share that cursor, and these helpers leave the reader open.

| Synchronous | Task | Returns |
| --- | --- | --- |
| `readTextSync(reader, maxBytes)` | `readText(reader, maxBytes)` | A UTF-8 string containing up to `maxBytes` bytes |
| `readLinesSync(reader, maxBytes)` | `readLines(reader, maxBytes)` | A sequence of UTF-8 lines from the remaining input |

`readTextSync` stops at the byte limit or EOF, whichever comes first. A zero
limit returns an empty string without advancing the cursor. It decodes the
bytes it read as strict UTF-8. If the limit cuts through a character, the call
throws `stream.readTextSync: invalid UTF-8` and leaves the following bytes
unread. [Rust bounded reads](https://doc.rust-lang.org/std/io/trait.Read.html#method.take)

`readLinesSync` requires the remaining input to fit within the limit,
including line endings. If it finds excess input, it consumes one extra byte
and throws `stream.readLinesSync: byte limit exceeded`. On success it splits
strictly decoded UTF-8 at LF and CRLF, removes the terminators, preserves lone
CR characters, and keeps blank lines. A trailing terminator adds no extra
line, and empty input yields an empty sequence. [Rust line splitting](https://doc.rust-lang.org/std/primitive.str.html#method.lines)

Both helpers require a nonnegative safe integer below the platform's
`usize::MAX`. Invalid limits throw before reading. Task variants start reading
when consumed and report the same errors as their synchronous counterparts.

```js
import { waitSync } from "jayess:async";
import { closeSync, openReadSync, readLines } from "jayess:stream";

function readConfigLines(path) {
  const reader = openReadSync(path);
  try {
    return waitSync(readLines(reader, 65536));
  } finally {
    closeSync(reader);
  }
}
```

Run `node custom-test/stream-read-text/run.js` to compare transpile-only output
with the compiled project and test file and subprocess readers. The saved
executable is under `custom-test/stream-read-text/dist/`. Run it from a writable
directory. It prints `42` and exits with code `42` on success.
