# Cooperative HTTP body transport

After `http.dispatch(server)` accepts a request, a native worker reads
its body. The local scheduler can run sibling tasks and timers during
the read. It calls the handler with the buffered bytes and passes the
finished response to the worker for transmission. [Stream backpressure](http-stream-backpressure.md)

`maxBodyBytes` applies before the handler runs. An oversized request
receives status `413`. A handler exception triggers an attempted `500`
response before dispatch propagates the exception.

Task deadlines and cancellation apply while dispatch waits on the
worker. Cancelling an accepted dispatch releases its local state. A
socket operation already in progress can continue until it finishes
or the peer disconnects. If an accepted request is abandoned before
dispatch hands off a reply, the transport attempts its default `500`
response.

Run `node custom-test/http-cooperative-transport/run.js` to build the
loopback probe and compare the generated Rust from both compiler modes.
The executable in `custom-test/http-cooperative-transport/dist/`
prints `42` after exercising a paused upload, a paused response reader,
and cancellation during an accepted body read.
