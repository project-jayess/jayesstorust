# Query strings

Import `parse`, `stringify`, `get`, `has`, and `set` from `jayess:querystring`. The module works in transpile-only and native builds with the Rust standard library.

- `parse(text)` returns a mutable object with string values. It ignores one leading `?` and empty segments, splits pairs at the first `=`, and gives missing values an empty string. The last occurrence of a decoded key wins.
- `get(values, key)` returns a string or `null`. `has(values, key)` checks whether the key exists. `set(values, key, value)` mutates and returns the same object, so existing aliases see the write. Parsed objects also work with `jayess:object`.
- `stringify(values)` accepts a string-valued mutable object or a string-valued object literal and serializes pairs in sorted key order.

Parsing decodes `+` as a space and percent escapes as UTF-8 bytes. Invalid escapes or invalid UTF-8 raise catchable Jayess exceptions. Serialization emits spaces as `+` and percent-encodes bytes outside ASCII letters, digits, and `-._~`.

Run `node custom-test/querystring/run.js` to build and run the probe. It prints `42` and saves the executable in `custom-test/querystring/dist/`.
Use `node custom-test/querystring/run-standalone.js` to run the standalone version.
