# Enumerating object fields

Use `keys(object)`, `values(object)`, or `entries(object)` from
`jayess:object` with fixed objects and mutable objects. All three return
immutable sequences in the same lexicographic UTF-8 key order. Each entry
is a two-slot array containing the key and its value.

Enumeration includes fields present with a `null` value and skips absent
fields. The result captures the current keys and values. Later insertion,
removal, or slot replacement leaves the captured entries intact. Nested
arrays, objects, and handles retain their identities.

```js
import { entries } from "jayess:object";

function main() {
  const scores = { second: 23, first: 19 };
  var total = 0;
  for (const pair of entries(scores)) {
    const [key, value] = pair;
    total = total + value;
  }
  return total;
}
```

Run `node custom-test/object-enumeration/run.js` to verify ordering,
field presence, and shared identity in both generation modes. The executable
prints `42` and is saved under `custom-test/object-enumeration/dist/`.
