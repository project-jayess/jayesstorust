# First-class variadic callables

A standalone named function value, function expression, or arrow with
a final rest identifier accepts different numbers of numeric rest
arguments through one callable signature. Omitted defaulted parameters
use their defaults, and the rest binding gets a fresh array per call.

```js
function total(base = 0, ...items) {
  var sum = base;
  for (const item of items) { sum = sum + item; }
  return sum;
}

function main() {
  const add = total;
  return add() + add(2, 20, 20);
}
```

Literal rest indices used by arithmetic can set a minimum argument
count. An out-of-range read from an optional position returns `null`.
The rest array supports indexed writes to existing positions,
destructuring, and iteration. Its length is fixed for that invocation.

Fixed arrays can spread across the whole call. A runtime spread from a
resizable array or immutable sequence can fill the rest portion after
the fixed arguments. Each spread snapshots its items before evaluating
the following argument.

Typed APIs still infer fixed signatures for inline callbacks and named
functions passed directly. Use a fixed-arity wrapper when a variadic
value needs to cross a fixed callback interface.

Run `node custom-test/variadic-callables/run.js` to compare Rust-only
output with the native build. The probe prints `42` and saves its
executable in `dist/`.
