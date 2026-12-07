# Sequences of Rust collections with borrowed text

A Rust `Vec<HashSet<&str>>`, `&[VecDeque<&str>]`, or
`Box<[BTreeSet<&str>]>` accepts a Jayess nested sequence or compatible
array. The outer sequence can have optional rows, and each collection can
have optional text elements.

For example, a Rust function can take
`Option<&[Option<VecDeque<Option<&str>>>]>`. The Jayess call
`flip_rows([[null, "終"], null, []])` passes a row with a null element, a
missing row, and an empty row. Those three states remain distinct across
the boundary.

Generated Rust borrows each row from the original Jayess sequence. The
outer Rust sequence owns the converted collections, and their string
references stay valid through the call and result conversion. Jayess
copies returned text, including static strings. Collections are supported
as direct sequence elements. Extra wrappers around borrowed rows, such as
`Vec<Arc<HashSet<&str>>>`, remain unsupported.

Run `node custom-test/rust-borrowed-collections/run-rows.js` from the
repository root. The probe compares transpile-only and native-build output,
then runs the executable. It prints `42` after checking heap ordering,
nullable rows and elements, and copied static text.
