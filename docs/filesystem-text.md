# Synchronous text files

Import `jayess:fs` to read, write, append, or check text files from a native Jayess program.

| Function | Behavior |
| --- | --- |
| `existsSync(path)` | Returns whether the path exists, following symbolic links. |
| `readTextSync(path)` | Reads the entire file as a UTF-8 string. |
| `writeTextSync(path, text)` | Creates a file or replaces its contents. Returns `null`. |
| `writeNewTextSync(path, text)` | Creates a new file exclusively and returns `null`. Throws if the path already exists. |
| `appendTextSync(path, text)` | Creates a file if needed and appends text. Returns `null`. |

Pass `true` as the third argument to `writeNewTextSync` to request Unix
mode `0755` at creation, subject to the process umask.

Paths and contents are strings. Relative paths resolve from the native program's working directory. Parent directories must already exist for writes and appends. An I/O failure or invalid UTF-8 throws a string with the operation name and the OS or Rust error. Handle it with `try/catch`.

```js
import { readTextSync, writeTextSync } from "jayess:fs";

function main() {
  const text = readTextSync("input.txt");
  writeTextSync("output.txt", text);
  return 0;
}
```

Transpile-only and native builds both support these imports. File operations execute when the native program runs. See [directory and path operations](filesystem-directory.md) for directory creation, listing, renaming, and file removal. Use the [binary helpers](filesystem-binary.md) to preserve raw bytes.

Run `node custom-test/filesystem-text/run.js` to build and run the probe in a fresh directory under `temp/`. It prints `Jayess → Rust` and exits with status `42`. To run the resulting executable directly, set its working directory to a scratch directory under `temp/`. It writes `jayess-text-probe.txt` there.
