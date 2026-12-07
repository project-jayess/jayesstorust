# Rust copy-on-write text and bytes

Jayess can call Rust functions that take or return `Cow<str>` or `Cow<[T]>` for supported slice elements. Signature discovery accepts the short name and the `std::borrow::Cow` and `alloc::borrow::Cow` paths, with an elided, `'_`, or `'static` lifetime.

Jayess passes owned Rust strings or vectors inside the `Cow` wrapper, including for parameters that require `'static`. Returned borrowed and owned variants are copied into independent Jayess strings, byte buffers, or immutable sequences. `Cow<[u8]>` maps to a byte buffer. Other supported slices use the existing sequence conversion rules, including per-element integer range checks. Elements that themselves contain Rust references remain outside this supported slice surface.

These wrappers work as direct values and inside supported tuples, options, boxed values, and result returns. The existing nested-argument type rules apply, including the requirement that a tuple field passed to `Option<Cow<…>>` be nullable.

Shared `&Cow` parameters borrow a temporary owned wrapper for the call,
including when the parameter is optional. A shared return such as
`&'static Cow<'static, str>` copies the wrapper's contents into Jayess.
The lifetime of the data inside a `Cow` is separate from the lifetime
of a reference to the wrapper.

Supported Rust vectors, borrowed slices, and boxed slices can also contain `Cow` elements. These map to immutable Jayess sequences, including nested sequences and nullable entries. Each byte row is copied independently.

Run `node custom-test/rust-cow/run.js` to verify both compiler modes, UTF-8 text, byte copies, nullable sequence entries, and copy-on-write numeric and tuple slices. All three executables print `42`.
