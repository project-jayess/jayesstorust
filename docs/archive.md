# Tar archives

`jayess:archive` provides `createTar(entries)` and `extractTar(bytes)`. Creation writes deterministic USTAR archives of regular files and directories. Extraction returns entries in archive order with `path`, `type`, `mode`, `size`, `mtime`, `bytes`, and UTF-8 `text` where available. [Rust tar builder](https://docs.rs/tar/0.4.46/tar/struct.Builder.html)

Each input entry needs a relative `path`. Files can supply `text` or `bytes`, and directories use `type: "directory"`. Optional `mode` and `mtime` set Unix permission bits and modification time in seconds. Defaults are `0644` for files, `0755` for directories, and zero for modification time.

Paths must be unique and cannot contain empty segments, `.`, `..`, backslashes, or colons. Malformed archives and unsupported entry types raise catchable exceptions. `extractTar` returns data in memory. See [tar directory trees](archive-directory.md) for filesystem packing and extraction.

`writeTarSync(path, entries)` and `readTarSync(path)` write or read an archive file. `writeTar` and `readTar` are task-returning versions that perform the work when consumed.

Run `node custom-test/archive/run.js` to compare compiler modes and build the native probe. Its executable prints `42` from a writable working directory.
