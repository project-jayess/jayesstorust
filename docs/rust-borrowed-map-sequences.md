# Rust sequences of maps with borrowed keys

Jayess can pass and receive Rust vectors, boxed slices, and shared slices
whose elements are supported `BTreeMap<&str, V>` or `HashMap<&str, V>`
values. A row can use `Option` to represent a nullable dictionary.
The sequence itself can also be optional.

On input, generated Rust keeps a shared borrow of each present row
until the native call and result conversion finish. The Rust maps
borrow the UTF-8 keys from those rows. On return, Jayess copies the
rows and keys into independent dictionaries, including keys with
`'static` lifetimes. Arguments keep the existing requirement that
borrowed keys live for the call.

The supported sequence elements are owned map rows with borrowed text
keys. Map values use the [existing dictionary conversions](rust-dictionaries.md).

Run `node custom-test/rust-borrowed-map-sequences/run.js` to compare
transpile-only output with a native build and run the executable.
The probe prints `42` and saves its executable under
`custom-test/rust-borrowed-map-sequences/dist/`.
