# Default arguments on Rust type aliases

Rust type aliases in imported signatures can supply default type and
`usize` const arguments. For example:

```rust
const WIDTH: usize = 2;
type Row<T = i16, const N: usize = WIDTH> = [T; N];

pub fn total(values: Row) -> i16 {
    values[0] + values[1]
}
```

Jayess sees the argument of `total` as a fixed array of two numbers.
Signatures can also supply just the type, as in `Row<bool>`, and use
the default length. A type default can refer to an earlier parameter,
as in `type Pair<T, U = Vec<T>> = (T, U);`.

Names in defaults resolve in the alias's declaring module. Explicit
arguments resolve at the use site. Const defaults use the same bounded
length evaluator as explicit arguments, and required arguments still
need to be supplied. Lifetime omission follows the existing borrow rules.

Run `node custom-test/rust-alias-defaults/run.js` to compare both compiler
modes and execute the probe. It prints `42` and saves the executable in
`custom-test/rust-alias-defaults/dist/`.
