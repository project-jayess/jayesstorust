# Mutable values in maps and sets

Maps and sets accept mutable dictionaries of strings, numbers, booleans, or byte buffers, and resizable numeric arrays. Dictionary entries can be nullable. Comparisons use the container's identity. Two containers with identical contents remain distinct, and updates through a retrieved alias preserve the key or member's identity.

Use `object.isDictionary(value, example)` to narrow a retrieved dictionary to the example's inferred element type. For example, `object.mutable({ sample: 0 })` selects numeric dictionaries. The compiler compares types, so the keys and contents can differ. The example is evaluated as an ordinary argument. `object.isStringDictionary(value)` selects string dictionaries directly. Use `array.isArray(value)` to narrow a retrieved resizable numeric array.

Run `node custom-test/collections-mutable-values/run.js` to compare transpile-only and native build output and verify updates through retrieved aliases. The executable prints `42` and is saved under `custom-test/collections-mutable-values/dist/`.

Run `node custom-test/collections-dictionary-shapes/run.js` to verify numeric and boolean dictionary narrowing in both compiler modes. The executable prints `42`.

Run `node custom-test/collections-nullable-dictionaries/run.js` to verify
byte-buffer dictionary identity and narrowing. Use `object.has` to distinguish
an existing entry containing `null` from a missing key.

[Dictionaries of shared data](collection-data-containers.md) extend this support to markup, parsed JSON, validation schemas, UTC dates, and compiled regular expressions.
