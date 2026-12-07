# Rust dictionaries with borrowed string keys

Jayess can pass fixed records and mutable dictionaries to Rust functions
that accept supported `BTreeMap<&str, V>` and `HashMap<&str, V>` shapes.
The generated wrapper borrows the UTF-8 key text from the Jayess
dictionary for the call. Shared and optional maps use the same rules.

Returned keys are copied into an independent Jayess dictionary. This
also applies when Rust returns a shared map or uses `&'static str`
keys. A Rust parameter that requires `&'static str` keys remains outside
the call-scoped conversion.

This conversion covers direct maps and maps in supported fixed
aggregates. [Rust sequences of borrowed-key map rows](rust-borrowed-map-sequences.md)
hold each row's key storage for the call. A map can also borrow
[strings or paths as values](rust-borrowed-map-values.md).

Run `node custom-test/rust-borrowed-map-keys/run.js` to verify that both
compiler modes emit identical Rust and execute the probe. It prints
`42` and saves its executable under
`custom-test/rust-borrowed-map-keys/dist/`.
