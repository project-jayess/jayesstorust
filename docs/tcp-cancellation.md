# TCP read and write cancellation

Use `readWithCancellation(socket, token)` or `writeWithCancellation(socket, bytes, token)` from `jayess:net` with a token from `jayess:async.createCancellationToken()`. Both return tasks. A native worker can share the token and call `cancel(token, reason)` while the calling thread waits.

An already cancelled token stops the operation before socket I/O. While the socket would block, the operation checks the token between short waits. Cancellation raises a catchable Jayess exception that includes the token's reason. The socket returns to blocking mode before the task completes and remains available for later operations.

If a write has already sent some bytes, cancellation leaves those bytes sent. A read that receives bytes or reaches EOF completes normally if that happens before it observes cancellation.

Run `node custom-test/tcp-cancellation/run.js` to verify both compiler modes and build the loopback probe. It prints `42` and saves the executable in `custom-test/tcp-cancellation/dist/`.
