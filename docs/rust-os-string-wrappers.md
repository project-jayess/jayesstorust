# Boxed, shared, and copy-on-write Rust OS strings

Jayess strings map to `Box<OsStr>`, `Rc<OsStr>`, `Arc<OsStr>`, and
`Cow<OsStr>` at Rust crate boundaries. Jayess creates the wrapper
from the input string. It supplies the owned variant of `Cow`,
including when the signature requires `Cow<'static, OsStr>`.
A shared reference to a wrapper borrows a temporary for the call.
[Rust OS string slice API](https://doc.rust-lang.org/std/ffi/struct.OsStr.html)

Returned wrapper contents are copied into Jayess strings and checked
for valid UTF-8, including a borrowed `Cow` variant. Supported optional
values and sequences use the same conversion. Pinned pointers to
unsized `OsStr` remain unsupported.

Run `node custom-test/rust-path-interop/run-os-wrappers.js` to compare
transpile-only and native-build output and run the executable. It
checks nullable boxes, a borrowed `Cow` result, and nullable shared
sequence elements, then prints `42`.
