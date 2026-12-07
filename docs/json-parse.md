# Parsing JSON

`parse(text)` from `jayess:json` returns an immutable JSON value handle. Objects and arrays can have shapes known only at runtime. Invalid input raises a catchable Jayess exception with a one-based byte offset. The parser and [validator](json-validation.md) use the same grammar and limits.

- `kind(value)` returns `null`, `boolean`, `number`, `string`, `array`, or `object`.
- `get(value, key)` and `at(value, index)` return a child handle or Jayess `null` if missing. A present JSON null has its own handle and `kind` reports `"null"`.
- `asString`, `asNumber`, and `asBoolean` return a typed scalar or Jayess `null` when the kind differs.
- `keys(value)` returns a sorted sequence of object keys, and `items(value)` returns a sequence of array elements. Both return empty sequences on other kinds.

Duplicate object keys keep the last value. Both `stringify` and `stringifyPretty` accept parsed handles, including handles nested inside ordinary Jayess arrays and records.

Run `node custom-test/json-parse/run.js` to verify both compiler modes and build the native probe. It prints `42` and saves the executable in `custom-test/json-parse/dist/`.
