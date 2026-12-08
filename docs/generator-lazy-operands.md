# Yielding in lazy generator expressions

A generator can suspend in the right operand of `&&`, `||`, or `??`, or in
an arm of `condition ? yes : no`. The guard evaluates once. The generator
executes the selected path and resumes it with `null` if it yields. A
short-circuited operand produces no item, and a yielded `null` still
produces an item.

```js
import { completion, next } from "jayess:iterator";

function* score(adjust) {
  return adjust ? ((yield "adjust") ?? 42) : 42;
}

function main() {
  const direct = score(false);
  const end = next(direct);
  if (!end.done) { return 1; }
  const suspended = score(true);
  next(suspended);
  next(suspended);
  const result = completion(suspended, 0);
  return result.value ?? 1;
}
```

An optional indexed read, such as `record?.[(yield "key") ?? "score"]`,
skips the subscript when the receiver is null. With a present receiver it
saves the receiver before suspension, then reads the current slot on resume.

An evaluated path can [suspend multiple times](generator-expression-stages.md).
Both arms of a conditional can contain yields, and only the selected arm
runs. Loop tests apply the same rules on each evaluation.
[Optional calls](generator-call-arguments.md) apply the presence check before
evaluating their arguments.

Run the probes under `custom-test/generator-lazy-operands`,
`custom-test/generator-conditional-operands`, and `custom-test/generator-optional-index`
with their `run.js` files. Each compares both compiler modes, prints `42`, and
saves the executable in its `dist/` directory.
