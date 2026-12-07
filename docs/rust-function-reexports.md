# Rust function re-exports

A Jayess `rust:` import can use the public name from an explicit
crate-root Rust re-export. For example, with
`pub use self::reverse as reverse_labels;`, import `reverse_labels` in
Jayess. The generated Rust calls the public alias using the original
function's argument and result conversions.

Discovery follows chains of unconditional `pub use self::…` and
`pub use crate::…` renames of supported crate-root functions. Grouped
renames and nested groups also work, for example
`pub use crate::{scoring::{total as score}, reverse as labels};`.
A root re-export can name a public function declared
in an unconditional inline module, including a nested inline module.
The compiler reads the signature in its declaring module, so local
aliases and length constants keep their meaning. [Qualified type paths](rust-type-aliases.md)
can refer to aliases and constants in other declared modules. Supplied
generic arguments resolve in the module containing the signature.

Re-export chains can cross module boundaries. Each step interprets
`self` as its own module, `crate` as the crate root, and `super` as its
parent. The resolver stops on cycles.

An intermediate module in a re-export path can be an alias. For example,
`use self::scoring as score_api;` followed by
`pub use self::score_api::total;` exposes `total` to Jayess. The private
module alias is used only to resolve the path.

Rust signatures can also use [renamed module paths](rust-type-aliases.md)
to refer to type aliases and length constants.

The file-based Jayess compiler also follows unconditional `mod name;`
declarations along a re-exported path. It reads Rust's conventional
`name.rs` or `name/mod.rs` layout inside the library source directory.
Discovery reads the modules needed for those paths and for types named
in the signatures. This works in
transpile-only mode. Conditional re-exports and custom
module paths outside the library source directory remain outside this
discovery path.

An unconditional public glob such as `pub use self::api::*;` exposes
supported public functions from that module. Direct definitions and
explicit imports take precedence. A name with conflicting function
sources is excluded from signature discovery.

An unconditional `#[path = "helpers/scoring.rs"]` can name a module file
within the library source directory. Paths use forward slashes, and child
module files resolve relative to the overridden file's directory.

Run `node custom-test/rust-fixed-arrays/run.js` to verify both compiler
modes and call Rust functions through grouped, chained, and nested
module-file re-exports, including a custom module path.
