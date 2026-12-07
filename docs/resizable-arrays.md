# Resizable arrays

`jayess:array` provides shared, growable arrays. Start with `array.mutable([value, ...])` using a nonempty fixed array. The compiler infers the allowed element types from its values. The new array has its own storage. Assigning that array to another binding creates an alias to the same storage.

| Operation | Behavior |
| --- | --- |
| `array.push(values, value)` | Append a value and return the new length |
| `array.pop(values)` | Remove and return the last value, or return `null` when empty |
| `array.resize(values, length, fill)` | Truncate or grow to the requested length, filling new slots |
| `array.get(values, index)` | Read a zero-based index, or return `null` for an invalid or missing index |
| `array.length(values)` | Read the current length |
| `array.snapshot(values)` | Copy the current slots into an immutable iterable sequence, preserving each value's identity |

Writes must fit the inferred element type. Elements may be scalars, byte buffers, [shared data values](collection-data-containers.md), fixed-shape aggregates, other mutable containers, or [callbacks with verified captures](mutable-objects.md#stored-callbacks). Each container edge descends into its element type, which prevents an outer container from being written into one of its own descendants. Stored aggregates and containers retain their identity. `for...of` takes a snapshot of the element values at loop entry, allowing the body to resize the outer array safely.

Run `node custom-test/resizable-array/run.js` to build and run the native probe.

Use [`slice`, `concat`, and `reverse`](array-copies.md) to copy selected or reordered slots into immutable sequences.
Use [array callbacks](array-callbacks.md) to map, filter, reduce, and search a snapshot, and [array ordering](array-ordering.md) to join or sort it.
