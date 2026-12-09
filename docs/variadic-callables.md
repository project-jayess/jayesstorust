# First-class variadic callables

A standalone named function value, function expression, or arrow with
a final rest identifier accepts different argument counts through
one callable signature. Omitted defaulted parameters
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

The rest array supports indexed writes to existing positions,
destructuring, and iteration. Its length is fixed for that invocation.

## Rest element types

An arithmetic operation or a typed call can infer a rest element type
from a literal index or a finite choice of indices. All rest arguments
then use that type. A required
read such as `trim(items[1])` sets the minimum at two rest arguments.
A read with a nullish fallback can infer the element type while allowing
an omitted item.

```js
import { trim } from "jayess:string";

const label = (...items) => trim(items[0] ?? "untitled");
const empty = label();
const named = label(" Jayess ", "beta");
```

Optional indices return `null` when out of range. An unconstrained rest
element defaults to `number`. Incompatible type requirements are
diagnosed during transpilation.

Fixed arrays can spread across the whole call. A runtime spread from a
resizable array or immutable sequence can fill the rest portion after
the fixed arguments. Each spread snapshots its items before evaluating
the following argument.

Typed APIs infer fixed signatures for inline callbacks and named functions
passed directly. Sort comparators, iterator helpers, and timers can also
adapt an existing variadic value with compatible argument types.
[Variadic native callbacks](variadic-native-callbacks.md)

Run `node custom-test/variadic-callables/run.js` to compare Rust-only
output with the native build. The probe prints `42` and saves its
executable in `dist/`.

Run `node custom-test/variadic-rest-types/run.js` for string and byte
rest arguments, including optional reads and string sequence spreads.
