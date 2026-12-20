# YAML configuration

`jayess:yaml` provides `parse(text)` and `stringify(data)` for simple configuration files. Both transpile to Rust without an external crate.

`parse` accepts root mappings and one level of child mappings indented by two spaces. Values may be booleans, null, finite numbers, bare or double-quoted strings, and inline arrays of scalars. A hash starts a comment outside double quotes. Double-quoted strings use JSON escape syntax. Use the [JSON accessors](json-parse.md) to inspect the returned value.

`stringify` takes a Jayess record, dictionary, or parsed configuration object. It emits sorted mapping keys and double-quotes strings. Malformed input raises a catchable exception with a line number. Deeper nesting, block scalars, anchors, aliases, and multiple documents are outside this subset.

Run `node custom-test/yaml/run.js` to compare compiler modes and build the native probe. The executable under `custom-test/yaml/dist/` prints `42` after checking round trips and error handling.

Run `node custom-test/yaml/run-standalone.js` to build the same probe
through the standalone compiler.
