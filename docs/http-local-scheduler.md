# HTTP tasks and the local scheduler

HTTP client tasks start their native transport workers when consumed.
An awaiting local task can suspend while a worker waits for its response.
Use `allSettledConcurrent` from `jayess:async` to run several controlled
or ordinary requests in one batch. Each request retains its configured
timeout and cancellation token. [Concurrent local tasks](async-local-scheduler.md)

An async HTTP body producer can await a concurrent batch while building its
next chunk. The producer still returns one chunk at a time. Empty chunks
are skipped and `null` ends the body. [Streaming responses](http-streaming.md)

```js
import { allSettledConcurrent, delay } from "jayess:async";
import { sendTextStream } from "jayess:http";

async function handler(request, reply) {
  const state = { sent: false };
  await sendTextStream(reply, async () => {
    if (state.sent) { return null; }
    state.sent = true;
    const [first, second] = await allSettledConcurrent([delay("4", 10), delay("2", 1)]);
    return `${first.value ?? ""}${second.value ?? ""}`;
  });
}
```

Each dispatch handles one request. The listener wait, request-body read,
and response write can suspend alongside other tasks.
An async handler or streamed body producer can also await work on the
consuming thread. [Cooperative HTTP transport](http-cooperative-transport.md) ·
[Listener waits](http-dispatch-local.md) · [Async handlers](http-async-handler.md)

Run `node custom-test/http-local-scheduler/run.js` to build and run the
loopback example. Its executable in `dist/` prints `42` after checking
streamed responses and cancellation by a sibling task.
