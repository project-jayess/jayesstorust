# Named Rust lifetimes at the Jayess boundary

Jayess imports Rust functions with named lifetime parameters, such as
`fn echo<'a>(value: &'a str) -> &'a str`. It applies the same conversions
as for elided borrows. Rust checks the original lifetimes when Cargo builds
the library. Returned borrowed text, buffers, and supported aggregate fields
are copied before call-scoped inputs are dropped.

Lifetime bounds such as `'a: 'b` work in both the parameter list and a
`where` clause. The compiler follows those bounds transitively to preserve
`'static` requirements. Rust iterators that borrow call-scoped input
cannot escape into Jayess. Type parameters, const parameters, and
non-lifetime `where` predicates remain outside signature discovery.

Rust line and block comments, including nested block comments, can appear
between signature tokens. For example, a comment between a lifetime and
its type has the same effect as whitespace.

Run `node custom-test/rust-cow/run.js` to verify both compiler modes and
exercise a borrowed `Cow` with separate lifetimes for the wrapper and data.
