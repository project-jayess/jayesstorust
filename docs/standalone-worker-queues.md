# Channels and work queues in the standalone compiler

Use `jayess:channel` to share a FIFO queue across native workers. Pass the
channel handle in the worker's arguments. Sending copies transferable data,
including byte buffers inside records. Type analysis for a channel's
example remains on the checklist. The standalone runtime checks that
messages contain transferable data with no handles.

```js
import * as channel from "jayess:channel";
import * as queue from "jayess:workqueue";
import { join } from "jayess:thread";

function sendScore(inbox, score) {
  channel.send(inbox, score);
  channel.close(inbox);
}

function main() {
  const inbox = channel.create(0);
  const sender = queue.run(sendScore, [inbox, 42]);
  const score = channel.receiveBlocking(inbox);
  join(sender);
  return score ?? 0;
}
```

`receive` checks immediately. `receiveBlocking` waits for a message or
close. `receiveWithin` also accepts a whole, nonnegative millisecond
timeout. A closed queue can be drained, and pending readers wake on close.

`runAll` takes an array literal of jobs with `callback` and `args` fields.
Each callback is a named Jayess worker and each argument list is a fixed
array. `joinAll` consumes the handles and returns an immutable sequence
in input order. [Standalone workers](standalone-workers.md)

Run `node custom-test/standalone-worker-queues/run.js` to build the probe.
The executable under `dist/` prints `42` after checking FIFO reads,
copied messages, shared handles, and ordered batch results.
