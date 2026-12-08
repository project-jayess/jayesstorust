# Writing and piping UTF-8 streams

Import these helpers from `jayess:stream`.

| Synchronous | Task | Behavior |
| --- | --- | --- |
| `writeTextSync(writer, text)` | `writeText(writer, text)` | Write UTF-8 bytes at the current cursor |
| `writeLineSync(writer, text)` | `writeLine(writer, text)` | Write UTF-8 text followed by one LF byte |
| `pipeTextSync(reader, writer, chunkSize)` | `pipeText(reader, writer, chunkSize)` | Copy and validate UTF-8 from a file or subprocess reader |

The helpers return `null` and leave the handles open. The task variants
perform I/O when consumed. The pipe takes a positive whole chunk size in
bytes and copies from the current cursor. For regular files, it takes the
source length when piping begins. Subprocess output is read until EOF.

The pipe carries up to three bytes across reads to complete a character
split across chunks. Malformed UTF-8 or an incomplete character at EOF
throws a catchable string. The validated prefix remains in the destination.
The reader advances through the chunks it has already read.
[Rust UTF-8 validation](https://doc.rust-lang.org/std/str/struct.Utf8Error.html#method.error_len)

```js
import { closeSync, openReadSync, openWriteSync, pipeTextSync } from "jayess:stream";

function copyText(source, destination) {
  const reader = openReadSync(source);
  try {
    const writer = openWriteSync(destination);
    try { pipeTextSync(reader, writer, 8192); }
    finally { closeSync(writer); }
  } finally {
    closeSync(reader);
  }
}
```

Run `node custom-test/stream-text/run.js` to compare transpile-only and
native output, then verify file and subprocess transfers with single-byte
chunks. The executable prints `42` and is saved under the probe's `dist/`
directory. Run the executable from a writable directory.
