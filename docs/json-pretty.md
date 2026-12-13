# Pretty JSON serialization

`stringifyPretty(value, indent?)` from `jayess:json` uses the same supported types, string escaping, and key order as [`stringify`](json-log.md).

Omit `indent` to use two spaces per nesting level. Set it to a nonnegative whole number to choose a different width. Zero produces compact output. Nonempty arrays and objects put each entry on its own line. Empty arrays and objects stay on one line. Invalid widths raise a catchable Jayess exception.

Run `node custom-test/json-pretty/run.js` to verify both compiler modes and build the native probe. It prints `42` and saves the executable in `custom-test/json-pretty/dist/`.

The standalone compiler supports compact and pretty serialization.
Its records use lexical key order. Run
`node custom-test/standalone-json/run.js` to verify escaping, indexing
parsed arrays, and indentation through the standalone library.
