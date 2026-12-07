# Recursive filesystem operations

Import these functions from `jayess:fs`. Both perform filesystem operations when the compiled program runs.

- `copyRecursiveSync(source, destination, options?)` copies a directory tree, including empty directories, and returns `null`. The destination must be a new directory with an existing parent outside the source tree. Copying rejects symbolic links and special files in the source. An error during copying can leave a partial destination.
- `removeRecursiveSync(path, options?)` removes a regular file or directory tree and returns the number of entries removed, including the root entry. A missing path returns zero. A directory removal does not follow symbolic links inside the tree. A symbolic link as the root is rejected, as are filesystem roots and directories containing the current working directory.

Paths must be nonempty strings without `..` components. Omit options or pass `{}`. Operational failures throw catchable strings prefixed with the function name. Run these operations on trees that stay stable during the call so traversal and removal see the same entries.

Run `node custom-test/filesystem-tree/run.js` from the repository root. The probe uses a fresh working directory under `temp`, verifies transpile-only output against the native build, and places the executable in `custom-test/filesystem-tree/dist`.
