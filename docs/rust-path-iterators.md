# Rust iterators over static paths

Jayess imports `std::path::Iter<'static>`,
`Components<'static>`, and `Ancestors<'static>` from Rust crate
functions. These iterators can be used directly or inside supported
adapters such as `Rev<Components<'static>>`. Iterator aliases share
one cursor across `next` and `for...of`.

Each pull copies the current path or component into a Jayess string.
Rust controls the traversal and component interpretation. For example,
`Path::new("é/終").components()` yields the text `"é"` and `"終"`.
[Rust path components](https://doc.rust-lang.org/std/path/struct.Path.html#method.components)

UTF-8 validation happens when the caller pulls an item. A non-UTF-8
item throws a catchable Jayess string. Signature discovery requires
static path data because the iterator can outlive the Rust call.
The compiler rejects path iterators borrowing a call-scoped input.

Run `node custom-test/rust-path-interop/run-iterators.js` to compare
transpile-only and native-build output and run the executable. It
checks shared cursors, reverse traversal, ancestors, and UTF-8
validation. The executable prints `42`.
