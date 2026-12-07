# Tar directory trees

`createTarFromDirectorySync(root)` packs regular files and directories below the root in sorted relative-path order, including empty directories. It uses standard file and directory modes and zero modification times for deterministic output. Other entry types, including symlinks, raise an error.

`extractTarToDirectorySync(bytes, targetDir)` validates the archive first, then writes beneath an opened destination directory handle. It creates missing directories and files, preserves existing files, and returns the number of archived entries. Existing directories can be reused. If a write fails, extraction attempts to remove the files and directories created during that call. The destination root may remain.

Task-returning versions omit the `Sync` suffix and perform the work when consumed. Each helper accepts an optional final `null` argument. See [tar archives](archive.md) for entry and path rules.

Run `node custom-test/archive-directory/run.js` to compare compiler modes and build the native probe. Run its executable in a writable working directory. It prints `42` after packing and unpacking a tree and checking that a collision preserves the existing file.
