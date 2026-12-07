# JSON serialization and logging

`stringify(value)` from `jayess:json` produces compact JSON from null, booleans, finite numbers, strings, arrays, and objects. It also supports sequences, resizable arrays, and mutable objects when their element types can be serialized. Fixed records keep their field order, and mutable objects use sorted keys. Unsupported types produce a compiler diagnostic. Non-finite numbers raise a catchable Jayess exception.

`jayess:log` formats text messages as `[level] message`. `debug` and `info` write to standard output, while `warn` and `error` write to standard error. `withLevel(level, message)` accepts an explicit level and uses standard error for `warn` and `error`.

`formatJson(level, value)` returns a compact object string containing `level` and `value` using the same serializer. It does not write to either stream. Use [`stringifyPretty`](json-pretty.md) for indented output. See [JSON validation](json-validation.md) for checking input text.

Run `node custom-test/json-log/run.js` to verify both compiler modes and build the native probe. It exercises both output streams and saves the executable in `custom-test/json-log/dist/`.
