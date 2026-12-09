# Sending values to generators

Import `next` and `receive` from `jayess:iterator`. A generator uses
`receive(yield item, example)` to yield `item` and read the value sent
by the next pull. The inferred type of `example` defines the accepted
shape. `receive` returns that shape or `null`.

```js
import { next, receive } from "jayess:iterator";

function* points() {
  const extra = receive(yield 19, 0);
  yield 19 + (extra ?? 0);
}

function main() {
  const cursor = points();
  next(cursor);
  return next(cursor, 23).value ?? 0;
}
```

The example evaluates after the yield resumes. It can be a scalar,
record, or another [supported iterator value shape](iterator-next.md).
Matching shared values retain their identity. A missing input or a
mismatched shape yields `null`, and plain `yield` expressions still
resume with `null`. The first pull starts the generator and discards
any supplied input.

`yield*` starts delegation with an ordinary pull and forwards later
inputs while the delegate is yielding. A `for...of` or `for await...of`
loop makes ordinary pulls. In an async generator use the same `receive`
expression, and consume the pull as `await next(cursor, value)`.
A cancelled pull leaves input already delivered to the producer in
effect when the next pull resumes it.

Run `node custom-test/generator-input/run.js` to compare transpile-only
and native-build output. The executable in `custom-test/generator-input/dist/`
prints `42` and exits with code `42`.
