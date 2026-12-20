# Dotenv

Import `parse(text)` and `stringify(values)` from `jayess:dotenv`. The module transforms text and objects in both compiler modes.

`parse` splits assignments at the first `=`, trims keys and values, and skips blank lines and lines beginning with `#`. The last assignment to a key wins. Quotes, backslashes, and inline hash characters in values are literal. The result is a mutable string-valued object that works with `jayess:object`.

`stringify` accepts parsed objects and fixed objects with string values. It emits sorted `KEY=value` lines with no trailing newline. Malformed assignments and values that cannot round-trip, such as multiline values, raise catchable Jayess exceptions.

Run `node custom-test/dotenv/run.js` to verify transpile-only output and build the native probe. It prints `42` and saves the executable in `custom-test/dotenv/dist/`.

Run `node custom-test/dotenv/run-standalone.js` to build the same probe
with the standalone compiler. It uses the shared Rust parser and formatter.
