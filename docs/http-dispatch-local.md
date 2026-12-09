# HTTP listener waits in local tasks

`http.dispatch(server)` suspends while it waits for a request. Sibling
tasks and timer callbacks can run between listener checks. Each consumed
dispatch handles one request on the calling thread.

```js
import { allSettledConcurrent, waitSync } from "jayess:async";
import * as http from "jayess:http";

function main() {
  const server = http.createServer((request, reply) => {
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

Closing the server through any alias rejects a pending dispatch with
`"http.dispatch: server is closed"`. A task deadline or cancellation
can stop the wait while leaving the listener available for later
dispatches. The scheduler checks the transport queue on a short
interval because the transport exposes a nonblocking receive operation.
After acceptance, dispatch can also suspend while reading the body and
writing the response. [Cooperative HTTP transport](http-cooperative-transport.md) ·
[Server lifecycle](http-server-lifecycle.md) ·
[Local deadlines and cancellation](async-local-controls.md)

Run `node custom-test/http-dispatch-local/run.js` to compare both
compiler modes and run the loopback example. It checks a dispatch
deadline, cancellation, a request started by a sibling task, and
listener closure.
The executable prints `42`.
