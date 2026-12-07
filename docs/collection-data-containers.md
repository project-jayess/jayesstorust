# Dictionaries and sequences of shared data

Maps and sets accept typed mutable dictionaries and immutable sequence
snapshots whose entries are markup, parsed JSON, validation schemas,
UTC dates, or compiled regular expressions. These entry types can also
include `null`. Create a dictionary with `object.mutable`, or a
sequence with `array.snapshot(array.mutable(values))`.

Dictionaries and sequences compare by identity. A dictionary retrieved
from a collection shares its mutable storage with the original. A
snapshot has independent slots and retains the original entries. A
second snapshot of the same input has a different identity.

Use `object.isDictionary(value, example)` or `array.isSequence(value, example)`
to narrow a retrieved value to the example's entry type. These predicates
also distinguish nullable entry types. Holding data in a collection adds
no Cargo dependency. Operations such as compiling a regular expression
or constructing a date still use their own dependencies.

Run `node custom-test/collections-data-containers/run.js` to verify
transpile-only and native-build output, aliasing through a retrieved
dictionary, and sequence snapshot identity. The executable prints
`42` and is saved under `custom-test/collections-data-containers/dist/`.
