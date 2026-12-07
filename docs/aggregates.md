# Arrays, objects, and binding patterns

Array literals have a fixed length and each slot has an inferred type. Integer literals read the type of one slot. A dynamic numeric index can return any element type in the array or `null` for a missing element.

Object literals have a fixed set of fields. Write field names as identifiers or quoted strings, as in `{ "outline-thickness": "3" }`. A field can be read with dot syntax, a string literal key, or a computed string key. A computed read can return any field type in the object or `null` for a missing field.

Write `{ name, active }` as shorthand for `{ name: name, active: active }`. Each entry reads its binding when the object is created. Shorthand and [literal spread](aggregate-spread.md) can be combined as `{ ...user, active }`.

[Computed object keys](computed-object-keys.md) allow a field name chosen from a finite set of string literals.

Run `node custom-test/object-shorthand/run.js` to verify shorthand, spread, and object rest through a native executable that prints `42`.

For a receiver with one known aggregate shape and a possible `null` value, use `receiver?.field` or `receiver?.[key]`. Optional access returns `null` for a null receiver and skips the key expression on that path. Repeat `?.` at each nullable step.

Writes update existing slots through any alias, including a `const` binding. A computed write checks the value against the selected slot's inferred type. An absent destination or incompatible value produces a runtime error. Explicit constructors provide [resizable arrays](resizable-arrays.md) and [mutable objects](mutable-objects.md).

Declaration and assignment patterns support array positions and elisions, object shorthand and aliases, computed string keys, and nesting. A default runs only when its projected value is `null`, including a missing element or field. A final rest binding receives a new aggregate containing the remaining entries. Computed keys are evaluated once and excluded from object rest. A present field whose value is `null` remains enumerable. The source expression runs once, and bindings or writes are processed in pattern order.

```js
const [{ name: label = "items" }, , ...counts] = [{}, 0, 42];
var count = 0;
[count] = counts;
```

Arrays, objects, and closures use reference-counted ownership. Aggregates retain the values stored in their slots. Equality compares aggregate and callable identity. The current compiler rejects writes to a slot whose type can contain a closure because a closure captured through that slot could form a reference cycle. Pattern assignments can target existing mutable bindings or existing aggregate members. The pattern evaluates each projection before writing its destination. [Implementation checklist](../checklist.md)
