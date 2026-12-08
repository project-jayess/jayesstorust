# Rust type aliases in imported signatures

Jayess resolves unconditional type aliases declared in the same Rust module
as an imported signature. Explicit paths starting with `self::`, `super::`,
or `crate::` can refer to aliases and length constants in declared modules.
For example, `type Row = (String, i16);` lets
`Vec<Row>` use the same conversion as `Vec<(String, i16)>`.

Aliases can refer to other supported aliases and use supported fixed-array
length constants. They can take unbounded type and lifetime parameters.
For example, `type View<'a, T> = &'a T;` preserves the static requirement
of `View<'static, str>`. Type arguments can themselves be alias
applications. A `const N: usize` parameter can take an integer literal
or a supported length constant. It can also take a braced length
expression such as `{ WIDTH + 1 }`. The compiler uses the bounded
array-length evaluator for integer arithmetic and constant references.
For example,
`type Row<T, const N: usize> = [T; N];` lets Jayess infer the length of
`Row<i16, 2>` during transpilation. The compiler bounds expansion depth
and size. Discovery handles unconditional aliases with unbounded type
and lifetime parameters or `usize` const parameters.

[Default generic arguments](rust-alias-defaults.md) allow an imported
signature to omit trailing types or lengths supplied by the alias.

[Rust functions with const array lengths](rust-const-functions.md) can
infer lengths through these aliases from fixed Jayess arguments.

An alias body resolves in its declaring module. Supplied types and length
constants resolve in the module using the alias. For example,
`super::layout::Row<self::Score, { self::COUNT + 1 }>` uses a type and a
length constant from the current module. Discovery walks declared module
paths, including module files, and native builds validate Rust visibility.

An unconditional named `use` starting with `self::`, `super::`, or
`crate::` can bring aliases and length constants into scope. Grouped
imports and `as` renames work, including chains through other modules.
For example, `use super::layout::{Row as Pair, WIDTH};` allows a
signature to use `Pair<i16, WIDTH>`. Discovery tracks type aliases
and length constants in their respective namespaces.

A path prefix can also name a declared child module or a renamed
module. For example, `use super::layout as shapes;` permits
`shapes::Row<i16, shapes::WIDTH>` in a signature. The compiler follows
unconditional module renames and stops at cycles.

[Standard-library imports](rust-standard-imports.md) also support named
imports and module aliases from `std`, `core`, and `alloc`.

Run `node custom-test/rust-fixed-arrays/run.js` to verify both compiler
modes with a borrowed array alias that contains optional tuple rows.
Run `node custom-test/rust-cow/run.js` to exercise aliases with separate
lifetimes for a borrowed wrapper and its contents.
