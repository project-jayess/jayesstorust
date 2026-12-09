# Rust string-keyed dictionaries

Jayess maps Rust `BTreeMap<String, V>` and `HashMap<String, V>` to mutable objects with the corresponding value type. Use `object.mutable(...)` to create an input dictionary and `object.get`, `object.has`, or `object.set` to access a returned dictionary.

Rust map keys can also be `Box<str>`, `Rc<str>`, `Arc<str>`, or
`Cow<'_, str>`. Jayess uses the text as the dictionary key. For `Cow`
keys it constructs owned text on input and copies either borrowed or
owned text on return.

[Borrowed `&str` keys](rust-borrowed-map-keys.md) use call-scoped borrows
on input and owned copies on return.

Rust maps can also use [path keys](rust-path-map-keys.md).

Calls can also take compatible fixed records directly, including `{}` for an empty map and records nested in sequence arguments. Each field is converted to the expected value type. A field with an incompatible type raises a compiler diagnostic before project output is written.

Owned maps and shared map references use the same conversion. Arguments construct a Rust map from the Jayess contents. Results copy keys and values into an independent Jayess dictionary, including when Rust returns a borrowed map. The Jayess dictionary uses sorted string keys for deterministic iteration.

Supported owned values include scalars, byte buffers, fixed aggregates, and nested containers. Maps also accept [borrowed string and path values](rust-borrowed-map-values.md). Optional fields preserve their presence, and a present `null` value can be distinguished from a missing key with `object.has`. Numeric values use the existing integer range checks.

Returned maps also support [fallible and borrowed aggregate entries](rust-fallible-collections.md).

Maps with [supported typed keys](rust-map-rows.md) use a sequence of key and value pairs.

Run `node custom-test/rust-dictionaries/run.js` to verify both compiler modes, optional and nested dictionaries, UTF-8 keys, and independent byte copies. The executable prints `42`.
