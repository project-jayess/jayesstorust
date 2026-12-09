# Chained property and index access

Read fields and subscripts on expression results, including values
returned by calls. Chained reads evaluate each receiver once. A
computed key runs after its receiver. Use optional access at each
nullable hop.

```js
function source() {
  return { rows: [{ value: 19 }, { value: 23 }] };
}

function main() {
  return source().rows[0].value + source().rows[1].value;
}
```

In a generator, a subscript can suspend on a receiver produced by
another expression. The compiler saves that receiver before the yield.
On resume it reads the selected slot from the saved receiver. Aliases
can still update its fields while the generator is suspended.
[Saving operands across a yield](generator-saved-operands.md)

```js
function* read() {
  return source().rows[(yield "index") ?? 1]?.value ?? 0;
}
```

Run `node custom-test/postfix-receivers/run.js` to compare the Rust
output from both build modes. Its executable checks that a call runs
once, that replacing the source binding leaves the saved receiver in
use, and that a write through an alias is visible after resumption.
It prints `42` and exits with status `42`.
