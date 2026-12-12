# Streaming file copies

`copySync(sourcePath, destinationPath)` from `jayess:stream` copies a regular
file's bytes to a new file and returns `null`. It opens the source first and
uses Rust's streaming copy, so it can transfer large files without buffering
the whole source. It closes both handles when the copy finishes. The new
file gets default filesystem permissions. [Rust streaming copy](https://doc.rust-lang.org/std/io/fn.copy.html)

Pass `true` as the third argument to preserve the source file's
permissions. The compiler uses this when copying a built executable to
its versioned filename.

The destination must be absent. Exclusive creation rejects existing files,
including aliases of the source, even if another copy reaches the same
destination concurrently. A failed source open leaves the destination
uncreated. A transfer failure after creation can leave a partial file. Errors
throw a catchable string prefixed with `stream.copySync`.
[Rust exclusive creation](https://doc.rust-lang.org/std/fs/struct.OpenOptions.html#method.create_new)

`copy(sourcePath, destinationPath)` returns a task that opens the paths when
consumed.

```js
import { waitSync } from "jayess:async";
import { copy } from "jayess:stream";

function copyReport(source, destination) {
  waitSync(copy(source, destination));
}
```

Run `node custom-test/stream-copy/run.js` to check both compiler modes and
save the native executable under `custom-test/stream-copy/dist/`. Run it from
a writable directory. It prints `42` and exits with code `42` on success.
