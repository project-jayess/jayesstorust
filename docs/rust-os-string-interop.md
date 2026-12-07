# Rust OS string interop

Jayess strings can cross a Rust crate boundary as `&std::ffi::OsStr`,
`OsString`, or `&OsString`. A borrowed `OsStr` uses the Jayess string
for the duration of the call. An owned `OsString` receives a copy, and
a shared reference to one uses a temporary owned string.
[Rust OS string slice API](https://doc.rust-lang.org/std/ffi/struct.OsStr.html)

Returned text is copied into a Jayess string. Rust OS strings can
contain data that cannot be represented as UTF-8, so the bridge throws
a catchable string if the conversion fails.
[Rust UTF-8 conversion](https://doc.rust-lang.org/std/ffi/struct.OsStr.html#method.to_str)

These types work in supported optional values, fixed aggregates,
sequences, and map entries. An optional OS string maps to a nullable
Jayess string. Mutable references and static input borrows remain
unsupported.

The bridge also accepts [boxed, shared, and copy-on-write OS strings](rust-os-string-wrappers.md).

Run `node custom-test/rust-path-interop/run-os-strings.js` to compare
both compiler modes and run the executable. It checks Unicode text,
nullable borrowed items, owned sequences, and a failed UTF-8
conversion. The executable prints `42`.
