# HTTP server state and scheduled waits

`http.state(server)` reports `"listening"` while the listener is open and
`"closed"` after `http.close(server)`. Every alias of the server reads the
same state. `http.getStatus(reply)` reads the reply's configured final
status. It starts at `200` and reflects later changes, including after
`http.end(reply)` seals the reply.

While a consumed `http.dispatch(server)` task is waiting for a request, it
runs due callbacks from the current thread's timer queue. Each callback
can read or close the server. Closing the listener during the wait raises
`"http.dispatch: server is closed"` at the site consuming the task. Once
an incoming request is selected, dispatch reads its body and invokes the
handler as described in the [HTTP server guide](http-server.md).

```js
import { waitSync } from "jayess:async";
import * as http from "jayess:http";
import { setTimeout } from "jayess:timers";

function stop(server) {
  http.close(server);
}

function main() {
  const server = http.createServer((request, reply) => {
    http.end(reply, "ready");
  });
  setTimeout(stop, 100, [server]);
  try {
    waitSync(http.dispatch(server));
  } catch (message) {
    if (message !== "http.dispatch: server is closed") { throw message; }
  }
  http.close(server);
  return 0;
}
```

Run `node custom-test/http-dispatch-timers/run.js` to compare the two
compiler modes and exercise listener closure and reply status over
loopback. The native probe prints `42` and saves its executable in
`custom-test/http-dispatch-timers/dist/`.
