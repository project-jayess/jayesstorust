# Computed keys in callable parameters

When a function value has no expected signature, Jayess can infer a fixed object shape for a destructured parameter when a computed key has a finite set of string literals. Conditional expressions, nullish coalescing, and short-circuit expressions can contribute to that set.

```js
const read = (side, { [side === 0 ? "left" : "right"]: value }) => value ?? 0;
const result = read(1, { left: 19, right: 23 });
```

The inferred object includes every possible key. Nested object patterns infer their own shapes. The key expression runs at call time and follows ordinary computed-read typing, which includes `null`. Arbitrary computed expressions still need an expected signature to supply the object shape.

Destructuring rest bindings use the inferred fixed shape. For an object pattern with a computed key, the rest binding can retain alternative keys that the current call did not select. Reads such as `rest.extra` add numeric fields to the inferred object. A literal rest index used by a numeric operator adds the required array positions. Optional reads such as `rest[0] ?? 0` can still use their fallback with a shorter inferred array.

Additional fields and positions inferred this way are part of the callable's fixed signature. A standalone function value with a final `...rest` parameter can infer a fixed arity from numeric uses of its literal rest indices. For example, `(...values) => values[1] * 2` takes two numeric arguments. If there is no required numeric rest use, the inferred signature takes no rest arguments. An expected signature can supply a different arity and types. A single function value still has one arity.

Run `node custom-test/callable-computed-keys/run.js` to verify this with a named function value and a nested arrow-function parameter. The probe compares source-only and native output and saves its executable in `dist`.

Run `node custom-test/callable-rest-shape/run.js` for extra rest fields, numeric rest indices, and local shadowing.

Run `node custom-test/callable-rest-arity/run.js` for named and anonymous function values with inferred rest arities.
