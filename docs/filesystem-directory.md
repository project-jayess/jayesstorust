# Synchronous directory and path operations

These `jayess:fs` functions run in the native program. Relative paths resolve from its working directory.

| Function | Behavior |
| --- | --- |
| `createDirectorySync(path)` | Creates one directory exclusively. Throws if it exists or its parent is missing. Returns `null`. |
| `createDirectoriesSync(path)` | Creates the directory and missing parents. Returns `null`. |
| `listSync(path)` | Returns a sorted snapshot of immediate UTF-8 entry names, including files and directories. Iterate it with `for...of`. |
| `walkSync(path, options?)` | Returns a sorted snapshot of descendant records. Omit options or pass `{}`. |
| `renameSync(fromPath, toPath)` | Renames or moves a path using the host filesystem's rename operation. Returns `null`. |
| `removeSync(path)` | Removes one file. Returns `null`. |

I/O failures throw catchable strings. Listing also throws if an entry name cannot be represented as UTF-8. Rename behavior follows the host OS, including replacement of an existing destination and failures across filesystems.

Run `node custom-test/filesystem-directory/run.js` to create a scratch directory under `temp/`, build the executable, and verify that it prints `a.txt` followed by `nested` and exits with status `42`. To run the resulting executable directly, use an empty scratch directory as its working directory.

## Walking a directory tree

Iterate the results of `walkSync` with `for...of`. Each record has a host-native `path` rooted at the supplied directory, a `relativePath` with slash separators, and a `type` of `file`, `directory`, or `other`. Results are sorted by `relativePath`. Symbolic links appear as `other` and are skipped during descent. The root must be a directory. Empty paths and parent-directory components throw catchable strings.

Run `node custom-test/filesystem-walk/run.js` to check traversal in a scratch directory under `temp/`. It prints three paths and exits with status `42`.
