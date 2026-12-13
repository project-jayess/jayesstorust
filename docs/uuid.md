# UUID helpers

`v4()` from `jayess:uuid` returns a random version 4 UUID in lowercase hyphenated form. It uses the pinned Rust `uuid` crate with the `v4` feature and the operating system's random source. [Rust UUID generation](https://docs.rs/uuid/1.18.1/uuid/struct.Uuid.html#method.new_v4)

`isUuid(text)` checks the 36-character shape and the four separator positions. It accepts non-hex characters in the other positions and leaves version and variant validation to the caller.

`isUuid` works in standalone `transpile()` output. Programs that call `v4()` use `transpileFile()` to generate Rust and a Cargo manifest or `compileFile()` to build the executable.

Run `node custom-test/uuid/run.js` to verify both project modes and build the native probe. It prints `42` and saves the executable in `custom-test/uuid/dist/`.

The [standalone temporary-path probe](filesystem-temp.md) also exercises
both UUID helpers and the shared manifest dependency.
