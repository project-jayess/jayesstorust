# Backpressure for streamed HTTP responses

`http.dispatch(server)` writes streamed responses on a native worker.
For chunked HTTP/1.1 replies, it flushes the headers and each body frame
before reading more data. A slow reader can stall the write while other
Jayess tasks and timers continue. [Local scheduler](http-local-scheduler.md)

An async body producer runs on the dispatch thread. The worker requests
the next chunk after draining the current one. Files, byte buffers,
text, and subprocess readers stay on the worker during transmission.
[Streaming sources](http-streaming.md)

Cancelling dispatch releases a pending async producer and stops further
source reads. The worker attempts to finish the response framing when
it reaches a read boundary. A socket call already underway may finish
in the background. A peer disconnect stops further pulls once a write
detects it. A producer exception propagates through dispatch.

HTTP/1.0 and legacy requests that negotiate identity encoding can buffer
the body to calculate `Content-Length`.

Run `node custom-test/http-stream-backpressure/run.js` to build the probe
and compare the emitted Rust from both compiler modes. The executable
in `custom-test/http-stream-backpressure/dist/` prints `42` after checking
incremental delivery, a paused reader, cancellation, and a peer disconnect.
