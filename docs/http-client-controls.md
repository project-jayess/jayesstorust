# HTTP client request controls

`requestWithTimeout(options, milliseconds)`, `requestWithCancellation(options, token)`, and `requestWithTimeoutAndCancellation(options, milliseconds, token)` return tasks with the same response fields as [`request`](http-client.md).

When consumed by `await` or `waitSync`, the task starts a native worker and waits for its response. With both a positive `options.timeoutMillis` and an explicit timeout, the shorter limit applies. An explicit timeout of zero expires immediately. A pre-cancelled token prevents the request from starting, and cancellation raises a catchable exception with the token's reason.

The waiting thread [runs due callbacks](http-scheduled-client.md), which
can cancel the request through its token.

After a cancellation or timeout, the worker can finish an in-flight transport operation in the background. A late response is discarded, and server-side effects from a request already sent can persist.

Run `node custom-test/http-client/run.js` to verify both compiler modes and build the loopback probe. It prints `42` and saves its executable in `custom-test/http-client/dist/`.
