# Loops in the standalone compiler

The standalone compiler supports `while`, `do...while`, classic `for`,
`for...of`, and `for...in`. A classic `for` may omit its initializer,
condition, or update. Its header bindings are visible in the condition,
update, and loop body. Postfix `++` and `--` update mutable numeric
bindings. Value loops accept [local binding patterns](standalone-aggregates.md).

```js
function main() {
  var total = 0;
  for (var index = 0; index < 5; index++) {
    if (index === 1) { continue; }
    total = total + index;
  }
  return total;
}
```

`continue` in a classic `for` runs the update before the next condition. In `do...while`, it tests the condition after the body. A `break` exits the innermost loop. Rust scopes release body locals at the end of each iteration.

Label a statement to target it with `break`. A `continue` label targets a
loop. Both transfers honor `finally`. A loop or conditional body can use a
single statement. Put local declarations inside braces.

`for...in` snapshots string keys. Arrays use numeric index order, fixed
records use field order, and mutable dictionaries use sorted keys.
`for await...of` pulls an async iterator in an async body.
[Standalone generators](standalone-generators.md)

Run `node custom-test/standalone-loops/run.js` to compare generated Rust and run the loop example. The built executable prints `42`. [Probe source](../custom-test/standalone-loops/src/main.js)
