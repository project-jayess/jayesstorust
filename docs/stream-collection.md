# Collecting complete streams

The `jayess:stream` collection helpers start at the current cursor of a
file reader or subprocess output reader. Aliases share the cursor, and
collection leaves the reader open.

| Synchronous | Task | Result |
| --- | --- | --- |
| `readAllBytesSync(reader)` | `readAllBytes(reader)` | Remaining bytes |
| `readAllTextSync(reader)` | `readAllText(reader)` | Remaining UTF-8 text |
| `collectBytesSync(reader, maxBytes)` | `collectBytes(reader, maxBytes)` | Remaining bytes up to a limit |
| `collectTextSync(reader, maxBytes)` | `collectText(reader, maxBytes)` | Remaining UTF-8 text up to a byte limit |

Text is decoded after all bytes have been assembled. A multibyte character
can span reads, and invalid UTF-8 throws a catchable string. At EOF the
helpers return an empty buffer or string.

The limit must be a nonnegative safe integer below the platform's
`usize::MAX`. An exact fit succeeds. To detect excess input, the collector
consumes one extra byte, then throws and leaves any later bytes available
at the cursor. Invalid limits throw before reading. Task variants start
reading when consumed.

Use [bounded text and line reads](stream-read-text.md) to read a UTF-8 prefix
or collect the remaining input as lines.

```js
import { collectTextSync, openReadSync, closeSync } from "jayess:stream";

function readConfig(path) {
  const reader = openReadSync(path);
  try {
    return collectTextSync(reader, 65536);
  } finally {
    closeSync(reader);
  }
}
```

Run `node custom-test/stream-collection/run.js` to compare both compiler
modes and verify file and subprocess readers. The executable prints `42`
and is saved under the probe's `dist/` directory. Run it from a writable
directory.
