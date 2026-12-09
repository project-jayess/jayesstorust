# Generator and async class methods

Named classes support `*method(...)`, `async method(...)`, and
`async *method(...)`. Add `static` before any of these forms to declare
a class-side method. Generator methods create cursors. An async method
without a star creates a one-shot task.

```js
import { waitSync } from "jayess:async";
import { next } from "jayess:iterator";

class Score {
  total = 19;

  *samples() {
    yield this.total;
  }

  async add(points) {
    this.total = this.total + points;
    return this.total;
  }
}

function main() {
  const score = new Score();
  const samples = score.samples();
  const first = next(samples);
  if (first.value !== 19) { return 1; }
  return waitSync(score.add(23));
}
```

The call selects `this` and evaluates parameter defaults. The cursor or
task retains that receiver even if the caller later reassigns its
binding. Reads inside the body see the receiver's live field values.
Generator methods use the usual yield, return, and cleanup rules. Async
methods use the same deferred execution and `await` behavior as async
functions. Async generator methods keep the receiver across both yield
and await suspensions. Constructors stay synchronous.
[Generators](generator-yields.md) · [Async functions](async-await.md) ·
[Async generators](async-generators.md)

Run `node custom-test/class-method-suspension/run.js` to build the probe.
It verifies instance and static calls, receiver retention, generator
cleanup, and deferred awaits. Its executable in
`custom-test/class-method-suspension/dist/` prints `42`.
