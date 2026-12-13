# String helpers

Import these helpers from `jayess:string`. They accept typed arguments and use the Rust standard library in both compiler modes.

| Functions | Behavior |
| --- | --- |
| `trim(text)` | Removes surrounding Unicode whitespace. |
| `startsWith(text, prefix)`, `endsWith(text, suffix)`, `includes(text, needle)` | Test for literal matches. |
| `indexOf(text, needle)` | Returns the first match's character index, or `-1`. |
| `slice(text, start, end?)` | Takes characters from the start index up to the exclusive end. Negative indexes clamp to zero, indexes past the end clamp to the string length, and an omitted end means the rest of the string. |
| `split(text, separator)` | Returns a read-only sequence of strings. A literal separator preserves empty segments, and an empty separator yields individual characters. |
| `replaceFirst(text, search, replacement)`, `replaceAll(text, search, replacement)` | Replace literal matches. An empty search leaves the text unchanged. |
| `padStart(text, length, fill?)`, `padEnd(text, length, fill?)` | Pad to the requested character length, repeating and truncating the fill as needed. The default fill is one space. |
| `repeat(text, count)` | Repeats the text. A nonpositive count produces an empty string. |
| `toLower(text)`, `toUpper(text)` | Convert ASCII letter case. |

Character indexes and lengths count Unicode scalar values, as string iteration does. Numeric arguments must be finite whole numbers. Unrepresentable padding and repetition sizes raise catchable Jayess exceptions. The Node.js compiler also accepts compiled patterns for both replacement helpers. [Regular expressions](regex.md)

Run `node custom-test/string/run.js` to generate Rust, compile the probe, and verify that it prints `42`. The executable is saved in `custom-test/string/dist/`.

Run `node custom-test/string/run-standalone.js` to verify the same literal
string operations through the standalone compiler library.
