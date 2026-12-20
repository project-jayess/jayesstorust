# INI configuration

Import `parse`, `stringify`, `getValue`, and `getSection` from `jayess:ini`. The module works in both compiler modes.

`parse(text)` returns a mutable object containing root strings and named sections. Each section is a mutable object of strings. Parsing ignores blank lines and lines that start with `#` or `;` after trimming. It splits assignments at the first `=` and trims keys and values. Repeated sections merge, and the last assignment to a key wins. Malformed lines and conflicts between a root key and a section name raise catchable Jayess exceptions.

`getValue(data, key)` retrieves a root string. `getSection(data, name)` retrieves a section for use with `jayess:object`. Both return `null` if the key is missing or the entry has the other type.

`stringify(data)` accepts parsed data or a fixed object containing strings and string-valued sections. An empty-string section key supplies root entries. The formatter writes root keys first, then sorts section names and keys. It rejects values and names that cannot round-trip through the parser, such as multiline values.

Run `node custom-test/ini/run.js` to verify transpile-only output and build the native probe. It prints `42` and saves the executable in `custom-test/ini/dist/`.

Run `node custom-test/ini/run-standalone.js` to build the same probe
with the standalone compiler. It uses the shared Rust parser and formatter.
