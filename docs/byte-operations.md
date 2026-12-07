# Byte ranges and comparisons

These `jayess:bytes` helpers operate on the same byte handles used by [binary file I/O](filesystem-binary.md).

| Function | Behavior |
| --- | --- |
| `fill(bytes, value)` | Sets every byte and returns the original handle. Aliases observe the change. |
| `slice(bytes, start, end?)` | Copies the range from `start` up to `end`. The default end is the byte count. |
| `concat(left, right)` | Copies both inputs into a new handle, in order. |
| `compare(left, right)` | Returns `-1`, `0`, or `1` in lexicographic byte order. |
| `startsWith(bytes, prefix)` | Checks whether the first bytes match the prefix. |
| `endsWith(bytes, suffix)` | Checks whether the last bytes match the suffix. |

Slice bounds must be finite integers. They are clamped to the range from zero to the byte count. An end at or before the start produces an empty handle. Fill values must be integers from 0 to 255. Invalid bounds and fill values throw catchable strings.

Run `node custom-test/bytes-operations/run.js` to build and verify the native probe. It prints `42` and exits with status `42`.

## Array conversions and type checks

`fromArray(values)` copies numbers from a fixed array, resizable array, or sequence into a new byte handle. Each number must be an integer from 0 through 255. An invalid number throws a catchable string.

`toArray(bytes)` returns a numeric snapshot that can be used with `for...of` or passed back to `fromArray`. Later changes to the byte handle leave the snapshot intact. `isBytes(value)` checks whether the current value is a byte handle, including when the value has a mixed or nullable type.

Run `node custom-test/bytes-conversion/run.js` to check round trips, snapshot behavior, and type checks.

## Constant-time content comparison

`secureEquals(left, right)` compares two byte handles using Rust's [`subtle::ConstantTimeEq`](https://docs.rs/subtle/2.6.1/subtle/trait.ConstantTimeEq.html). Equal-length inputs are compared without an early exit based on their contents. Different lengths return false immediately.

Use `transpileFile()` to generate a Cargo project or `compileFile()` to build it. The compiler adds the pinned Cargo dependency when generated code calls `secureEquals`. Run `node custom-test/bytes-secure-equals/run.js` to verify native comparison and transpile-only project generation.
