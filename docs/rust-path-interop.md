# Rust path interop

Rust crate functions can accept `&std::path::Path`, `PathBuf`, or
`&PathBuf` as Jayess strings. Imported names and aliases that resolve
to these standard types work with the same conversions.

The bridge borrows the string for a `&Path` parameter. It constructs
an owned `PathBuf` when the signature calls for one and keeps a
temporary buffer alive for an `&PathBuf` parameter. The conversion
preserves path text and performs no filesystem lookup.
[Rust Path API](https://doc.rust-lang.org/std/path/struct.Path.html#method.new)

Jayess copies the text from owned and borrowed path results, including
`&'static Path`. A Rust path that cannot be represented as UTF-8 throws a
catchable string. [Rust path text conversion](https://doc.rust-lang.org/std/path/struct.Path.html#method.to_str)

Optional paths map to nullable strings. Sequences with owned
`PathBuf` elements use the same conversion, including nullable
elements. [Sequences and collections of `&Path`](rust-borrowed-path-sequences.md)
borrow the original strings. [Sequences of `&PathBuf`](rust-borrowed-text-buffers.md)
use call-scoped owned buffers. Mutable path references and static
input borrows remain unsupported.

Path types also work in [fixed-size Rust arrays](rust-fixed-path-arrays.md).

The bridge also accepts [boxed, shared, and copy-on-write paths](rust-path-wrappers.md).

Run `node custom-test/rust-path-interop/run.js` to compare transpile-only
and native output and run the executable. It checks Unicode, path
spelling, null entries, and non-UTF-8 results. The executable prints `42`.
