# Suspending generator case labels

A generator `switch` can use an ordinary or a suspending expression as a
case label. Jayess saves the discriminant once and evaluates labels in
source order until it finds a match. When a label yields, the next pull
resumes the expression with `null`. The finished expression supplies
the value for the case comparison.
A [delegated label](generator-delegated-values.md) uses the delegate's
completion after its items finish.

```js
import { completion, next } from "jayess:iterator";

function* choose(value) {
  switch (value) {
    case 0: return 0;
    default: return 1;
    case (yield "first test") ?? 1: return 19;
    case (yield "second test") ?? 2: return 42;
  }
}

function main() {
  const iterator = choose(2);
  next(iterator);
  next(iterator);
  next(iterator);
  const final = completion(iterator, 0);
  return final.value ?? 1;
}
```

The first pull yields `"first test"`. Its resumed value `1` fails the
case comparison, so the second pull yields `"second test"`. The third
pull matches the resumed label `2` and completes with `42`. Later
labels are skipped after a match. `default` runs only after every label
fails, even when it appears earlier in the source.

Cases use [Jayess switch equality](control-flow.md#switch). A selected
arm keeps its lexical scope and may yield during cleanup before a
`break` or `continue` takes effect.

Run `node custom-test/generator-yield-case-labels/run.js` to compare
transpile-only Rust with the native build. The executable in `dist/`
prints `42` and exits with status `42`.
