# Mutable dictionaries in shared libraries

Use `{ $dictionary: "number" }` in `exportParameters` to receive a
mutable string-keyed dictionary. The ABI represents it as a sequence of
two-field records, with the key first and the value second. The generated
C header declares the concrete layouts.

The compiler copies input entries into a new dictionary. If a key occurs
more than once, the last entry wins. Returned entries are sorted by key
and own their keys and values. A dictionary can contain nullable values,
and a `$nullable` wrapper around the dictionary preserves the difference
between a null dictionary and one with no entries.

Use the sequence release function in the generated header, or the
[whole-result release function](native-export-release.md) if the
dictionary is inside a returned aggregate or status.

Run `node custom-test/shared-library-buffers/run.js` to verify both
compiler modes. Its native caller checks duplicate keys, sorting, null
values, and recursive release.
