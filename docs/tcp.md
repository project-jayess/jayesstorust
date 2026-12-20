# TCP sockets

Import TCP operations from `jayess:net`. They use the Rust standard library and work in both compiler modes.

- `bind(host, port)` opens a listener. Pass port `0` for an OS-assigned port, then read it with `localPort(listener)`.
- `connect(host, port, options?)` returns a task for a connected socket. A positive whole `timeoutMillis` bounds connection attempts after address resolution. Zero or an omitted option uses the host's default connection behavior.
- `accept(listener)` returns a task for the next connection.
- `read(socket)` returns a task for up to 8 KiB of bytes or `null` at clean EOF. TCP reads can return partial data.
- `write(socket, bytes)` returns a task that completes after writing the entire buffer.
- `localAddress` and `localPort` work on listeners and sockets. `remoteAddress` and `remotePort` report a connected peer. `close(handle)` closes all aliases to the handle.

Socket tasks are consumed with `await` or `waitSync`. Socket and listener failures raise catchable Jayess exceptions. See [TCP read and write cancellation](tcp-cancellation.md), [connection timeout and cancellation](tcp-connect-control.md), and [listener callbacks](tcp-listener.md).

Run `node custom-test/tcp/run.js` to verify both compiler modes and build a native loopback probe. It prints `42` and saves the executable in `custom-test/tcp/dist/`.

Run `node custom-test/tcp/run-standalone.js` to check the same connection,
byte exchange, EOF, and alias closure through the standalone compiler.
The basic tasks perform blocking socket I/O when polled. A peer can make
progress during a blocking read or accept from another thread or process.
Listener callbacks and cancellation remain in the [standalone checklist](../checklist.md#pending-work).
