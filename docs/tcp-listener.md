# TCP listener callbacks

`listen(host, port, handler, options?)` from `jayess:net` binds a listener and registers a callback that takes one connected socket. Pass port `0` for an OS-assigned port and read it with `localPort(listener)`. Set `{ scheduled: true }` to opt into automatic dispatch on the current thread.

`dispatch(listener)` returns a task. Consuming the task accepts one connection and invokes the registered callback on the consuming thread. If the callback returns a task, dispatch waits for it before completing. Errors propagate to the caller, and another dispatch can handle the next connection. `accept(listener)` is also available when the caller needs the socket directly.

Scheduled listeners check for one ready connection per turn on the [timer queue](timer-callbacks.md). Drive the queue with `timers.runNext()`, an awaited timer sleep, or a running native window. The scheduler checks the listening socket without waiting for an incoming connection. A scheduled callback runs to completion before another connection is dispatched for that listener. Callback errors propagate to the caller driving the queue and stop scheduled dispatch. Explicit `accept` and `dispatch` still work on a scheduled listener.

The callback may capture data whose types cannot form an ownership cycle through the listener. Callbacks capturing live socket or listener handles are rejected. Closing the listener cancels its scheduled work and releases its callback and listening socket.

Run `node custom-test/tcp-listener/run.js` to verify both compiler modes and build the loopback probe. It prints `42` and saves the executable in `custom-test/tcp-listener/dist/`.

Run `node custom-test/tcp-scheduled-listener/run.js` to verify scheduled and explicit accepts on one listener, byte delivery, and cancellation on close.
