# HTTP requests and scheduled callbacks

Consuming a `jayess:http` request task starts a native worker for the
transport. The consuming thread runs due callbacks while it waits for
the response. This lets a callback dispatch a local request and run
the linked handler or streaming producer on the original thread.

```js
import { waitSync } from "jayess:async";
import { setTimeout } from "jayess:timers";
import * as http from "jayess:http";

function handler(request, reply) {
  http.end(reply, "42");
}

function serve(server) {
  waitSync(http.dispatch(server));
}

function main() {
  const server = http.createServer(handler);
  const url = `http://127.0.0.1:${http.localPort(server)}/`;
  try {
    setTimeout(serve, 0, [server]);
    const response = waitSync(http.request({ url, timeoutMillis: 2000 }));
    return http.text(response) === "42" ? 42 : 1;
  } finally {
    http.close(server);
  }
}
```

The timeout and cancellation helpers use the same wait. A scheduled
callback can cancel an active request, and the consumer checks its
token and time budget after each callback returns. A callback runs to
completion, including any nested waits it performs. The transport can
finish in the background if the consumer exits the wait early.

Use `allSettledConcurrent` to advance several request waits on one
consuming thread. [HTTP tasks and the local scheduler](http-local-scheduler.md)

Run `node custom-test/http-scheduled-client/run.js` to verify source-only
generation and native compilation. The executable in `dist/` streams a
reply to both plain and timed requests, checks scheduled cancellation,
and prints `42`.
