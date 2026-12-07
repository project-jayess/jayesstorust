# Mutable objects

Use `object.mutable({ ... })` from `jayess:object` to copy a nonempty fixed record into shared storage with a mutable set of keys. The initial fields determine the allowed value types. Assigning the mutable object to another binding shares its storage.

| Operation | Behavior |
| --- | --- |
| `object.set(item, key, value)` | Insert or replace a string key |
| `object.remove(item, key)` | Remove a key and return whether it existed |
| `object.get(item, key)` | Read the value, or return `null` when absent |
| `object.has(item, key)` | Test key presence, including keys whose value is `null` |

Use [`fromEntries` and `assign`](object-updates.md) to build an object from pairs
or copy compatible fields onto an existing object.

Use these operations to access mutable fields. `for...in` snapshots the keys in sorted order, so writes and removals inside the loop can proceed without invalidating iteration. Empty objects are falsey, and equality compares storage identity.

Fields accept scalars, byte buffers, [shared data values](collection-data-containers.md), fixed-shape aggregates, nested mutable containers, and callbacks with verified captures. Each container slot has a structurally smaller type than its enclosing container. Stored aggregates and containers preserve identity when stored or read.

## Stored callbacks

Named functions and closures can be stored in a mutable object or a resizable array when their captures are safe to retain. A closure can capture verified callbacks directly, through fixed-shape aggregates with protected callable slots, or through an immutable snapshot created by `array.snapshot`. It can also capture dynamic containers whose nested types hold only data. A live dynamic container that can hold callbacks could later acquire a reference to the closure, so take a snapshot when you need to retain its current callbacks.

Run `node custom-test/container-callbacks/run.js` to verify shared state, nested dynamic captures, and snapshots that retain callbacks after the original array changes.

Run `node custom-test/mutable-object/run.js` to build and exercise the native probe.

Run `node custom-test/container-ownership/run.js` to check shared identity, removal, and nested reads across both mutable container types.
