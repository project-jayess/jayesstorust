# Typed failures from timer callbacks

A non-string value thrown by a timeout or interval callback rejects its
`done` task. This covers synchronous callbacks and callbacks that return
an async task. The timer stops, and another driver can continue processing
the queue. Await `done` or pass it to `waitSync` to catch the original value.

```js
import { waitSync } from "jayess:async";
import { isArray } from "jayess:array";
import { setTimeout } from "jayess:timers";

function main() {
  const reason = [19, 23];
  const timer = setTimeout((value) => { throw value; }, 0, [reason]);
  try { waitSync(timer.done); }
  catch (caught) {
    if (isArray(caught) && caught === reason) { return caught[0] + caught[1]; }
  }
  return 1;
}
```

Run `node custom-test/timer-typed-failures/run.js` to check identity retention,
independent queue dispatch, and that a failed interval stops. The executable
in `custom-test/timer-typed-failures/dist/` prints `42`.
