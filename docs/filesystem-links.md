# Inspecting filesystem links

`lstatSync(path)` from `jayess:fs` returns the usual
[`statSync` fields](filesystem-metadata.md) plus `isSymbolicLink`.
It reports metadata for the final path component itself. A dangling
link has `exists: true` and `isSymbolicLink: true`, while `statSync`
follows the link and reports that its target is missing. For a link,
`isFile` and `isDirectory` are false and `size` is zero.

`readLinkSync(path)` returns the link's target path as a UTF-8 string.
A relative target remains relative to the link's containing directory.
This works for dangling links as well. Reading a non-link, a missing
path, or a target path that cannot be represented as UTF-8 throws a
catchable string.

Use [`realPathSync`](filesystem-real-path.md) to follow the link and obtain
the canonical absolute path to its target.

The deferred and background modules also export `lstat` and
`readLink`. They return tasks with the same results and error behavior
when consumed.

Run `node custom-test/filesystem-links/run.js` to compare both compiler
modes and execute the probe. The runner creates links in a fresh
directory under `temp/` and uses directory junctions on Windows.
The executable prints `42`.
