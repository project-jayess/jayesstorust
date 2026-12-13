# TOML configuration

`jayess:toml` provides `parse(text)` and `stringify(data)`. Use `transpileFile()` or `compileFile()` so Jayess can write the pinned TOML dependency to the generated Cargo manifest. Transpile-only mode writes the project without invoking Cargo. [Rust TOML value API](https://docs.rs/toml/latest/toml/enum.Value.html)

The standalone compiler library exposes the same functions through its file
APIs. [Standalone Cargo and TOML probe](standalone-cargo.md)

`parse` returns the same dynamic value type as [`jayess:json`](json-parse.md). Use the JSON accessors to inspect tables, arrays, strings, booleans, and numbers. TOML syntax errors, date and time literals, non-finite numbers, and integers outside the safe integer range raise catchable exceptions.

`stringify` takes a Jayess record, dictionary, or parsed configuration object. It formats nested tables and arrays and raises a catchable exception for a null value or a non-object root.

Run `node custom-test/toml/run.js` to compare the two compiler modes and build the native probe. The executable under `custom-test/toml/dist/` prints `42` after verifying round trips and error handling.
