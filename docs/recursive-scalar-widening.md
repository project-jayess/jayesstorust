# Scalar alternatives in recursive layouts

Jayess can infer a fixed record or array through several recursive
passes. A pass can add possible scalar types to an existing field,
including fields inside fixed aggregates. The compiler keeps replaying
while each field's known alternatives only grow and the layout stays
the same.

```js
function rotate(depth) {
  if (depth === 0) { return null; }
  const previous = rotate(depth - 1);
  return {
    left: previous?.middle ?? false,
    middle: previous?.right ?? false,
    right: previous?.left ?? 42,
  };
}
```

The numeric type starts in `right` and then reaches `middle` and `left`.
Each field eventually allows both numbers and booleans. The limit on
layout changes still applies to a recursive result that embeds an entire
previous result and grows a new layer on each call.

Run `node custom-test/recursive-field-widening/run.js` to compare
transpile-only and native output. The probe passes a number through
twelve fields and prints `42`. Its executable is saved in `dist/`.
