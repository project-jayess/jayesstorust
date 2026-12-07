# Yield in generator literals

A Jayess generator can suspend while evaluating an array element, an object
property, or a template interpolation.
It resumes with `null`, then evaluates the remaining parts of the literal in
order.

```js
function* scores() {
  const [left, right] = [(yield "scores") ?? 19, 23];
  return `total=${(yield "format") ?? (left + right)}`;
}
```

The first pull yields `"scores"`. The next finishes the array and yields
`"format"`. The final pull completes the generator with `"total=42"`.
Read the returned string with `completion` from `jayess:iterator`.

An entry can be a spread. Either a computed key or its value can suspend,
and a property with a static key can suspend while computing its value.
[Later array and object entries](generator-literal-entries.md) preserve
earlier entries across suspension. A [later template interpolation](generator-saved-operands.md)
likewise saves earlier interpolation values.

A `yield`, `yield*`, or `throw` statement can also suspend while computing
its operand. The outer statement takes effect after the operand resumes.
For example, `` throw `stopped:${(yield "warning") ?? 42}`; `` yields
`"warning"` and throws `"stopped:42"` on the next pull.

Run `node custom-test/generator-yield-literals/run.js` to compare both build
modes and verify evaluation order. The executable prints `42`, exits with
status `42`, and is saved in the probe's `dist/` directory.
