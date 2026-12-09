# Delegation inside generator expressions

`yield* source` can suspend an expression in a generator. It evaluates
the source once and yields its remaining items. The enclosing expression
resumes after the delegate finishes, including any yielding cleanup.
Earlier operands keep their evaluated values and a skipped branch
leaves its delegate untouched.

```js
import { isInteger } from "jayess:number";

function* child() {
  yield 19;
  return 40;
}

function* parent() {
  const score = yield* child();
  if (isInteger(score)) {
    yield score + 2;
  }
}
```

When the compiler can trace the cursor to its generator, the expression
uses its [inferred completion shapes](generator-shaped-delegation.md).
Otherwise it uses the default types from `completion(cursor)` without a
shape example. These include numbers, booleans, strings, byte buffers,
and null. Use a type guard when the completion has several possible
types. Arrays, strings, and sequences used as sources finish with null.

To read a shaped completion from an opaque cursor, keep a reference to the source, delegate with
`yield* source;`, then read `completion(source, example)`. A whole
`return yield* source;` forwards the retained completion directly,
including supported shared shapes. [Completion reads](iterator-next.md) ·
[Delegated returns](generator-delegated-return.md)

Run `node custom-test/generator-delegated-values/run.js` to compare both
compiler modes and run the native example. It verifies argument order,
selected branches, loop tests, and cleanup, then prints `42`.
