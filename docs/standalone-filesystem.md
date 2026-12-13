# Paths, trees, and JSON files in the standalone compiler

The standalone library provides `Sync` operations and deferred tasks
in `jayess:fs`. The same task-returning names in `jayess:fs/background`
start native workers at the call site.

| Operations | Result or behavior |
| --- | --- |
| `exists`, `stat`, `lstat`, `readLink`, `realPath` | Look up a path, following links where the operation specifies. |
| `createDirectory`, `createDirectories`, `list` | Create directories and list names in sorted order. |
| `copy`, `rename`, `remove`, `writeNewText` | Copy contents, move a path, remove a file, or create a file exclusively. |
| `walk`, `copyRecursive`, `removeRecursive` | Walk directories, copy a tree into a new destination, or remove a tree and count its entries. |
| `readJson`, `writeJson` | Parse a JSON file or serialize a JSON-compatible value. |
| `tempFile`, `tempDirectory` | Create a uniquely named entry in the host temporary directory. [Temporary paths](filesystem-temp.md) |

For tree operations, omit the options argument or pass `{}`. Paths
are checked before traversal and recursive removal preserves filesystem
roots and the working-directory tree. [Directory walks](filesystem-walk.md) · [Recursive operations](filesystem-tree.md)

```js
import { createDirectoriesSync, writeJsonSync } from "jayess:fs";
import { readJson } from "jayess:fs/background";
import { asNumber, get } from "jayess:json";
import { waitSync } from "jayess:async";

function main() {
  createDirectoriesSync("temp/standalone-filesystem");
  const path = "temp/standalone-filesystem/score.json";
  writeJsonSync(path, { points: 42 });
  const score = waitSync(readJson(path));
  return asNumber(get(score, "points")) ?? 0;
}
```

Deferred writes serialize their values when consumed. Background JSON
writes serialize before starting the worker and background JSON reads
parse when consumed. [JSON files](filesystem-json.md)

Run `node custom-test/standalone-filesystem/run.js`. The executable
prints `42` and uses `temp/standalone-filesystem/` by default. Pass a
scratch directory as its first argument to use another location.
