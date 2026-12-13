# Generators in the standalone compiler

Use `function*`, `async function*`, or a generator method to create a
cursor. Calling it sets up its arguments. The body runs on the first
pull, and each alias advances the same cursor.

```js
import { completion, next, receive } from "jayess:iterator";

function* points() {
  const extra = receive(yield 19, 0);
  return 19 + (extra ?? 0);
}

function main() {
  const cursor = points();
  next(cursor);
  next(cursor, 23);
  return completion(cursor).value;
}
```

`iterator.next` returns `{ done, value }` and distinguishes a yielded
`null` from exhaustion. `receive(yield item, example)` evaluates the
example when the producer resumes and checks the supplied value's shape.
Plain `yield` expressions resume with `null`. `yield*` consumes the
delegate's current cursor and returns its completion value. For arrays,
strings, sequences, and Rust ranges, the completion value is `null`.

Async pulls return one-shot tasks. Use `await next(cursor)`,
`waitSync(next(cursor))`, or `for await...of` in an async body. One pull
can wait on a cursor at a time. Dropping a pending pull releases that
claim. A later pull can resume the producer with its state intact.

Loops, cases, handlers, and `finally` blocks can suspend. Pending typed
exceptions and labeled transfers continue after cleanup. The runtime uses
Rust ownership for suspended values. It checks storage and values
acquired during a pull for paths back to the cursor. Completion releases
the producer's state and retains its result. Weak references used for
cycle checks may conservatively cover aliases the producer has finished
using.

Sync completion without an example exposes scalar or byte-buffer results.
With an example, the runtime accepts the evaluated shape and inferred
alternatives. `receive` uses the same rule for sent values. Async completion
exposes the retained result. [Standalone shape inference](standalone-shape-flow.md#generator-examples)

Run the probes under `custom-test/standalone-generators`,
`custom-test/standalone-async-generators`, `custom-test/standalone-generator-control`,
and `custom-test/standalone-generator-storage`. Each `run.js` compares
Rust-only and native build output and saves a native executable in `dist/`.
