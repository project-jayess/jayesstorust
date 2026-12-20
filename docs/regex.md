# Regular expressions

Import `create(pattern, flags?)` from `jayess:regex` to compile a pattern. The optional flags string accepts `i` for case-insensitive matching, `m` for multiline anchors, and `s` for dot-all matching. Invalid patterns and unknown or repeated flags raise catchable Jayess exceptions. The implementation uses Rust regex syntax, which supports named captures and omits look-around and backreferences. [Rust regex syntax](https://docs.rs/regex/1.12.2/regex/#syntax)

- `test(regex, text)` reports whether there is a match.
- `exec(regex, text)` returns the first match or `null`. Its sequence contains the full match followed by captures, with empty strings for unmatched groups.
- `matchAll(regex, text)` returns a sequence of those match sequences.
- `split(regex, text)` returns the strings between matches.
- `replaceFirst(regex, text, replacement)` and `replaceAll(regex, text, replacement)` accept Rust replacement syntax such as `$1` for a capture. The `jayess:string` versions also accept compiled patterns and keep their text-first argument order.
- `isRegex(value)` checks for a compiled regex handle.

Use `transpileFile()` to generate a Cargo project without building, or `compileFile()` to build it. Projects that use regex operations include the pinned Rust `regex` crate. Literal string replacement remains available through `transpile()` without Cargo.

Run `node custom-test/regex/run.js` to verify both project modes and build the native probe. It prints `42` and saves the executable in `custom-test/regex/dist/`.

Run `node custom-test/regex/run-standalone.js` to verify the standalone
compiler's regex handles and Cargo dependency selection.
