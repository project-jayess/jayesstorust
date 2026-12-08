# TCP connection timeout and cancellation

`jayess:net` provides three task-returning connection helpers. Pass `{}` when no connection options are needed.

- `connectWithCancellation(host, port, options, token)` stops waiting when the token is cancelled. A positive `options.timeoutMillis` also bounds the wait.
- `connectWithTimeout(host, port, options, milliseconds)` bounds the whole wait, including address resolution.
- `connectWithTimeoutAndCancellation(host, port, options, milliseconds, token)` applies both controls.

Consume the task with `await` or `waitSync`. An explicit timeout of zero expires immediately. Cancellation and timeouts raise catchable Jayess exceptions. A pre-cancelled token prevents dialing. Once a worker enters an OS resolver or connect call, that call can finish in the background after Jayess stops waiting. Any socket it returns after that point is dropped.

The consuming thread [dispatches due timer callbacks](async-worker-timers.md)
while the connection is pending.

Run `node custom-test/tcp-connect-control/run.js` to verify both compiler modes and build the loopback probe. It prints `42` and saves the executable in `custom-test/tcp-connect-control/dist/`.
