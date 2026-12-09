# Async HTTP request handlers

An async handler passed to `http.createServer` can await a pending task
while other local tasks continue. Dispatch retains the request and
reply across the await, then sends the response when the
handler completes. The same rule applies to a synchronous handler
that returns an async task.

```js
import { allSettledConcurrent, waitSync } from "jayess:async";
import * as http from "jayess:http";
import { sleep } from "jayess:timers";

function main() {
  const server = http.createServer(async (request, reply) => {
    await sleep(5);
    http.end(reply, "ready");
  });
  try {
    const url = `http://127.0.0.1:${http.localPort(server)}/`;
    const [served, client] = waitSync(allSettledConcurrent([
      http.dispatch(server),
      http.request({ url, timeoutMillis: 2000 }),
    ]));
    const response = client.value;
    return served.status === "fulfilled" && response !== null && http.text(response) === "ready" ? 0 : 1;
  } finally {
    http.close(server);
  }
}
```

A handler rejection surfaces through the dispatch task. Dispatch
attempts a `500` response when a handler fails or an accepted dispatch
is cancelled while the handler is suspended. A dropped dispatch seals
its reply and releases any buffered response or pending body producer.
The listener remains available for later requests.

The handler runs on the dispatch thread. A cutoff can take effect while
the handler, request body read, or response write is suspended.
[Cooperative HTTP transport](http-cooperative-transport.md) ·
[Listener waits](http-dispatch-local.md) ·
[Local task deadlines and cancellation](async-local-controls.md)

Run `node custom-test/http-async-handler/run.js` to compare both compiler
modes and check resumption by a sibling task, cancellation after
acceptance, and reuse of the listener. The executable prints `42`.
