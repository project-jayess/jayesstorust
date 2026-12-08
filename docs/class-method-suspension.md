# Generator and async class methods

Named classes support `*method(...)` and `async method(...)` on the
instance and class sides. Add `static` before either form to declare a
class-side method. Call a generator method to create a cursor, or call
an async method to create a one-shot task.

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
functions. Constructors stay synchronous. The roadmap tracks async
generators and shared scheduling. [Generators](generator-yields.md) ·
[Async functions](async-await.md) · [Async roadmap](../roadmap/async.md)

Run `node custom-test/class-method-suspension/run.js` to build the probe.
It verifies instance and static calls, receiver retention, generator
cleanup, and deferred awaits. Its executable in
`custom-test/class-method-suspension/dist/` prints `42`.
