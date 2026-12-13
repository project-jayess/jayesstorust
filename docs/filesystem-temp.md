# Temporary files and directories

`jayess:fs` exports `tempDirectorySync(prefix)` and
`tempFileSync(prefix, suffix)`. Both create an entry in the host temporary
directory and return its path. A file starts empty. The name places a random
UUID between the prefix and suffix. Creation retries on a name collision
without replacing an existing entry.

Use `tempDirectory` or `tempFile` for a deferred task, or import those
names from `jayess:fs/background` to start a native worker immediately.
Invalid name fragments and filesystem failures raise catchable Jayess
exceptions. Prefixes and suffixes cannot contain path separators or
other characters that are invalid in portable filenames. Suffixes cannot
end in a dot or space.

The caller owns the created entry and can remove it with the filesystem
helpers. Run `node custom-test/filesystem-temp/run.js` to verify all three
execution modes using a scratch directory under `temp/`.

```js
import { readTextSync, removeSync, tempFileSync, writeTextSync } from "jayess:fs";

function main() {
  const path = tempFileSync("jayess-example-", ".txt");
  try {
    writeTextSync(path, "42");
    return readTextSync(path) === "42" ? 42 : 1;
  } finally {
    removeSync(path);
  }
}
```

The standalone compiler supports the same entry points. Referencing one
adds the pinned `uuid` crate to the generated Cargo manifest. Use
`transpileFile()` to emit the sources or `compileFile()` to build the project.
Run `node custom-test/standalone-filesystem-temp/run.js` to verify both
paths and save the executable under the probe's `dist/` directory.
