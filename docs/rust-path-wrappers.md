# Boxed, shared, and copy-on-write Rust paths

Rust crate functions can accept `Box<Path>`, `Rc<Path>`, `Arc<Path>`,
and `Cow<Path>` as Jayess strings. The bridge constructs a `PathBuf`
from the input and converts it to the requested wrapper. For `Cow`,
Jayess supplies the owned variant, including when Rust requires a
`'static` lifetime. A shared reference to a wrapper borrows a temporary
wrapper for the call. [Rust boxed paths](https://doc.rust-lang.org/std/path/struct.PathBuf.html#method.into_boxed_path)

Jayess copies the text from returned wrappers, including borrowed
`Cow` contents. Returned paths must be valid UTF-8. As with direct
path parameters, these conversions preserve spelling.

Wrappers can appear in supported optional values and sequences.
Sets and heaps use Rust path equality and ordering before converting
their results to Jayess sequences. Pinned pointers to unsized `Path`
remain outside the bridge.

Run `node custom-test/rust-path-interop/run-wrappers.js` to compare
transpile-only and native-build output and run the executable. It
prints `42` after checking nullable boxed paths, shared paths,
borrowed copy-on-write results, and set ordering.
