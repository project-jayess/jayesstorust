# Borrowed string and path values in Rust maps

Jayess dictionaries and compatible fixed records can supply Rust maps
with `&str` or `&Path` values. A single `Option` around the value
type maps to a nullable string. A key with a null value remains
present, and `object.has` distinguishes it from a missing key.

The generated code keeps the dictionary storage borrowed through the
call and conversion of the result. This supports maps with borrowed keys
and values together, shared map parameters, and sequences containing
nullable map rows. Returned strings and paths are copied, including
static values. Returned path text must be valid UTF-8.

Maps also support [entries backed by temporary native text buffers](rust-stored-text-map-entries.md).

The bridge supports call-scoped immutable input borrows. Static input
references, mutable references, and borrows nested inside a map value
such as `Vec<&str>` remain unsupported.

Run `node custom-test/rust-path-interop/run-map-values.js` to compare
transpile-only and native-build output and run the executable. It checks
copying returned values, null entries, nullable rows, and static
values. The executable prints `42`.
