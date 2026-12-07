# Rust path keys in maps

Rust `HashMap` and `BTreeMap` with path keys map to Jayess dictionaries
with string keys. The compiler accepts fixed Jayess records or compatible
mutable objects as inputs. Supported keys include `PathBuf`, `&Path`,
`Box<Path>`, `Cow<Path>`, and owned `Rc` or `Arc` pointers to `Path`
or `PathBuf`.

For `&Path` keys, the input strings stay borrowed through the Rust call
and conversion of its result. This works for direct map arguments and
for sequences of maps with optional rows. Returned keys, including
`&'static Path`, are copied into independent Jayess dictionaries and
checked for valid UTF-8.

Rust applies its path equality and ordering rules to the keys. If two
Jayess strings compare equal as Rust paths, the Rust map treats them as
one key. Returned keys preserve the spelling stored in the Rust map.

Run `node custom-test/rust-path-interop/run-maps.js` to compare
transpile-only and native-build output and run the executable. The
probe verifies Unicode keys, copied results, and nullable map rows.
It prints `42`.
