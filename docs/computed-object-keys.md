# Computed object keys

Use `[expression]: value` in an object literal when the key expression
selects from a finite set of string literals. For example:

```js
function build(active) {
  return { name: "Victor", [active ? "score" : "pending"]: 42 };
}
```

Each computed key runs once, before its value. Entries run from left to
right, and the last entry for a key supplies its value. Computed keys
can appear with ordinary fields and spreads of fixed objects.

A computed key with multiple possible names can leave some fields
absent. The compiler uses the same presence tracking as computed object
rest. In an object with optional fields, reads are nullable and absent
fields are skipped by key iteration. A present field containing `null`
still has a key. The compiler lays out candidate
keys in source order. Use `object.mutable` and `object.set` for arbitrary
runtime keys.

Run `node custom-test/computed-object-keys/run.js` to compare transpile-only
and native-build output and run the executable. The probe prints `42`.
