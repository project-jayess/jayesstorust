# Lexical path helpers

`jayess:path` shapes strings using the native target's path syntax. These helpers operate on path components without accessing the filesystem.

| Function | Behavior |
| --- | --- |
| `join(...parts)` | Combines path strings using host path rules and normalizes the result. No arguments produce `.`. |
| `normalize(path)` | Removes redundant separators and current-directory components, and resolves parent components lexically. Unresolved parents remain in relative paths. |
| `dirname(path)` | Returns the parent directory, the root for a root path, or `.` for a path with no parent directory. |
| `basename(path)` | Returns the final filename component or an empty string when the path has no filename. |
| `extname(path)` | Returns the last filename extension including its leading dot, or an empty string. |
| `isAbsolute(path)` | Checks whether the path is absolute under the target's rules. |
| `separator()` | Returns the target path separator. |
| `delimiter()` | Returns the target path-list delimiter. |

The Node.js and standalone compilers support these helpers in both build
modes. Run `node custom-test/path-lexical/run.js` to build the path probe and
check the host-specific output. Use `run-standalone.js` in any of the path
probe directories to build its standalone version.

## Path records

`parse(path)` returns five strings. `root` contains the host path prefix and root separator when present. `dir` contains the directory portion. `base` contains the filename, `ext` its final extension with the leading dot, and `name` the filename without that extension. Missing components are empty strings.

`format(parts)` accepts the same fields in any order, with omitted fields treated as empty strings. It uses `dir` when present and falls back to `root`. It uses `base` when present and otherwise combines `name` and `ext`, adding a leading dot to the extension if needed. A path round trip can discard redundant separators.

Run `node custom-test/path-parts/run.js` to verify rooted paths, dotfiles, and records with omitted fields.

## Absolute and relative paths

`resolve(...parts)` combines the inputs under host path rules, resolves the result against the native program's working directory, and normalizes it. An empty path resolves to the working directory. An absolute part replaces earlier components according to the host's path rules.

`relative(fromPath, toPath)` resolves both inputs and constructs a path from the first to the second. Matching paths produce an empty string. Paths on different volumes produce the absolute destination. Common components are compared lexically, with no filesystem case or symlink lookup.

These helpers can operate on paths that do not exist. Failures to obtain an absolute UTF-8 path throw a catchable string. Native builds using these helpers require Rust 1.79 or later. [Rust path resolution](https://doc.rust-lang.org/std/path/fn.absolute.html)

Run `node custom-test/path-resolution/run.js` to verify working-directory resolution and relative and cross-volume paths.
