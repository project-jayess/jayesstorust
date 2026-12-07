# Building and updating objects

Use `fromEntries(pairs)` from `jayess:object` to build a mutable object from
two-item arrays of the form `[stringKey, value]`. It accepts fixed arrays,
resizable arrays, and immutable sequences, including the output of
[`entries`](object-enumeration.md) for supported values.

The compiler infers the object's value type from the pairs and applies the
same [storage rules](mutable-objects.md) as `object.mutable`. Repeated keys
take the last supplied value. An empty fixed input creates an empty object
whose value type is `null`.

`assign(target, source)` copies the source's present fields and returns the
original target. A mutable target accepts fixed or mutable sources when the
field types fit. A fixed target accepts a fixed source whose fields already
exist on the target and have compatible types. Fields that can hold
closures follow the existing fixed-field write restriction.

The copy captures the source fields after both arguments have evaluated.
That lets the source and target be aliases. Nested values keep their
identities. A present source `null` is copied, while an absent source field
leaves the destination field alone. If a sparse fixed target lacks a
required destination field, the operation throws before writing any fields.

```js
import { assign, fromEntries, get } from "jayess:object";

function main() {
  const scores = fromEntries([["left", 19]]);
  assign(scores, { right: 23 });
  return (get(scores, "left") ?? 0) + (get(scores, "right") ?? 0);
}
```

Run `node custom-test/object-updates/run.js` to verify both build modes.
The executable prints `42`, exits with status `42`, and is saved under
`custom-test/object-updates/dist/`.
