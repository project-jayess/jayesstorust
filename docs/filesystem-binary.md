# Binary files and byte values

`jayess:fs` reads binary files with `readBytesSync(path)` and creates or replaces them with `writeBytesSync(path, bytes)`. Reads return a new byte handle. Writes return `null`. I/O errors throw catchable strings.

Use [`appendBytesSync` or `appendBytes`](filesystem-append-bytes.md) to add bytes to the end of a file.

| `jayess:bytes` function | Behavior |
| --- | --- |
| `fromUtf8(text)` | Encodes text into a new byte handle. |
| `toUtf8(bytes)` | Decodes valid UTF-8 and throws on invalid input. |
| `length(bytes)` | Returns the byte count. |
| `get(bytes, index)` | Reads a byte at a zero-based index. |
| `set(bytes, index, value)` | Mutates the byte and returns the same handle. Aliases observe the change. |
| `equals(left, right)` | Compares byte contents. Use `===` to compare handle identity. |

Reads and writes accept whole, in-range indices. Mutation requires a whole number from 0 to 255. Invalid indices and values throw catchable strings.

See [byte ranges and comparisons](byte-operations.md) for slicing, concatenation, fill, and ordering.

Run `node custom-test/filesystem-binary/run.js` to build and run the probe under `temp/`. It writes bytes `FF 00`, reads them back, prints `255`, and exits with status `42`.
