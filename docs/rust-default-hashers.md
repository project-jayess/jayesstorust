# Explicit default hash builders in Rust imports

Jayess accepts Rust `HashMap<K, V, RandomState>` and `HashSet<T, RandomState>`
where it accepts the corresponding signatures with an implicit default
hash builder. Signature discovery recognizes `RandomState` and the standard
paths `std::hash::RandomState` and `std::collections::hash_map::RandomState`.
Rust calls still construct the standard default hash builder. Imported maps
still require supported text keys, and sets still require supported ordered
elements for deterministic returns. A different hash builder requires its
own conversion.

Run `node custom-test/rust-dictionaries/run.js` and
`node custom-test/rust-sets/run.js` to verify both compiler modes and run
the probes. The executables print `42` and are saved under each probe's
`dist/` directory.
