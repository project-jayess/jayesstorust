# Canonical filesystem paths

`realPathSync(path)` from `jayess:fs` returns an absolute UTF-8 path
to an existing filesystem entry. It resolves symbolic links and
normalizes path components using the host filesystem. On Windows the
result uses the extended-length path syntax returned by Rust.
[Rust filesystem canonicalization](https://doc.rust-lang.org/std/fs/fn.canonicalize.html)

Missing entries, dangling links, and paths that cannot be represented
as UTF-8 throw catchable strings. Use [`jayess:path.resolve`](path.md#absolute-and-relative-paths)
when you need to resolve a path lexically, including a path you plan to create.

`realPath(path)` from `jayess:fs` defers the lookup until task
consumption. The same function from `jayess:fs/background` starts
the lookup on a worker immediately. Both tasks return the resolved
path or raise the error when consumed.

Run `node custom-test/filesystem-links/run-real-path.js` to compare
transpile-only and native-build output and run the probe. It checks
that a link and its target resolve to the same absolute path, that a
resolved path can be used for filesystem operations, and that a
dangling link raises an error. The executable prints `42`.
