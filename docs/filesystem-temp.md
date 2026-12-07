# Temporary files and directories

`jayess:fs` exports `tempDirectorySync(prefix)` and
`tempFileSync(prefix, suffix)`. Both create an entry in the host temporary
directory and return its path. A file starts empty. The name places a random
UUID between the prefix and suffix. Creation retries on a name collision
without replacing an existing entry.

Use `tempDirectory` or `tempFile` for a deferred task, or import those
names from `jayess:fs/background` to start a native worker immediately.
Invalid name fragments and filesystem failures raise catchable Jayess
exceptions. Prefixes and suffixes cannot contain path separators or
other characters that are invalid in portable filenames. Suffixes cannot
end in a dot or space.

The caller owns the created entry and can remove it with the filesystem
helpers. Run `node custom-test/filesystem-temp/run.js` to verify all three
execution modes using a scratch directory under `temp/`.
