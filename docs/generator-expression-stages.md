# Multiple yields in a generator expression

An evaluated expression can suspend several times. Each pull resumes the
previous `yield` with `null`, evaluates the next operands in source order,
and stops at the next yield or completion. Operands already evaluated keep
their values across suspension, including the identity of shared objects.

```js
import { completion, next } from "jayess:iterator";

function* score(state) {
  return state.base + ((yield "first") ?? 17) + ((yield "second") ?? 23);
}

function main() {
  const state = { base: 2 };
  const cursor = score(state);
  next(cursor);
  state.base = 0;
  next(cursor);
  next(cursor);
  const result = completion(cursor, 0);
  return result.value ?? 1;
}
```

The first two pulls yield `"first"` and `"second"`. The last pull completes with
`42` because the generator evaluated `state.base` before the first
suspension.

Short-circuit operators, conditional arms, and optional access still wait
for their guards before evaluating a branch. A selected branch resumes
through all of its yields. A loop test finishes every reached yield before
selecting the body or exiting. Each new evaluation of the test starts with
fresh operands.

An inner yield in a yield operand runs first. For example,
`yield ((yield "inner") ?? "outer");` yields `"inner"` and then `"outer"`.
[Delegated expressions](generator-delegated-values.md) resume after the
selected source finishes.

Run `node custom-test/generator-expression-stages/run.js` to compare both
compiler modes and build the native probe. The executable under the probe's
`dist/` directory prints `42` and exits with status `42`.
