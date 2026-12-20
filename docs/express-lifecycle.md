# Express deadlines and connection lifecycle

| Listener option | Default | Behavior |
| --- | --- | --- |
| `headerTimeoutMillis` | `10000` | Closes a connection if its HTTP headers remain incomplete. Also limits the TLS handshake. |
| `bodyTimeoutMillis` | `30000` | Limits the time from complete headers through body receipt, including time waiting for a receive slot. Sends `408` when the peer can still receive it. |
| `handlerTimeoutMillis` | `30000` | Drops a pending middleware or handler task after its deadline and sends `504`. |
| `shutdownTimeoutMillis` | `5000` | Limits the time allowed for outstanding requests to finish after shutdown begins. |

Receive deadlines measure total elapsed time across successive reads. Set a header, body, or handler timeout to `0` to disable that deadline. Set `shutdownTimeoutMillis` to `0` for immediate shutdown.

When the transport reports a client disconnect, Express drops the pending local task and releases its request slot. An incomplete upload is cleaned up. Jayess observes cancellation and handler deadlines between async polls. Synchronous work runs until it returns, and actions already taken by the handler still apply.

`app.close()` and the `stop` callback stop accepting requests. Work already in progress can finish within the shutdown period. Calling `stop` again keeps the original deadline.

```js
import express from "jayess:express";
import { print } from "jayess:console";
import { setTimeout } from "jayess:timers";

function main() {
  const app = express();
  app.get("/", (req, res) => res.send("Ready"));
  const options = { port: 0, headerTimeoutMillis: 5000, bodyTimeoutMillis: 15000,
    handlerTimeoutMillis: 10000, shutdownTimeoutMillis: 2000 };
  return app.listen(options, (port, stop) => {
    print(port);
    setTimeout(stop, 60000);
  });
}
```

The Express transport uses Hyper's HTTP/1 connection driver. Response producers receive backpressure through a bounded channel and stop when the response is dropped. The concurrency limit covers body intake, handler execution, and response streaming. [Hyper HTTP/1 server options](https://docs.rs/hyper/1.8.1/hyper/server/conn/http1/struct.Builder.html)

Run `node custom-test/express/run.js` to verify the transport over loopback and build the demo executable. The probe checks fragmented headers and bodies, multipart cleanup, cancellation while a handler is suspended, and HTTPS.
