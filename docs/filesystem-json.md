# JSON files

Use `readJsonSync(path)` and `writeJsonSync(path, value)` from
`jayess:fs` to read and write JSON files. Reads return a parsed value
for inspection with `jayess:json` helpers. Writes accept JSON-compatible
Jayess values, including parsed JSON, and replace the file contents.

`readJson` and `writeJson` from `jayess:fs` return deferred tasks.
The same names in `jayess:fs/background` start file I/O on a native
worker. A background write serializes its input before starting the
worker. A background read parses the returned text when consumed.

Filesystem errors and malformed JSON raise catchable exceptions.
Run `node custom-test/filesystem-json/run.js` to verify both compiler
modes and exercise all three APIs in a scratch directory under `temp/`.
