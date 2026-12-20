# Path globbing

`jayess:glob` provides `matches(path, pattern)` for relative path strings and `globSync(root, pattern)` for matching entries below a directory. Both work in Rust source-only projects without an external crate.

- `*` matches zero or more characters within a path segment.
- `?` matches one Unicode scalar value within a segment.
- A complete `**` segment matches zero or more path segments.
- Both slash styles are accepted as separators when matching. Empty segments are ignored.

For example, `globSync("assets", "**/*.png")` finds entries ending in `.png` directly inside `assets` and in its subdirectories. Results use forward slashes and are sorted by relative path. Matching includes directory entries. The traversal and error behavior follow [`fs.walkSync`](filesystem-directory.md).

Run `node custom-test/glob/run.js` to build and run the probe. The generated executable prints `42` and can be run again from the repository root.

Run `node custom-test/glob/run-standalone.js` to exercise the shared glob
matcher and traversal through the standalone compiler.
