# HTTP handler composition

`compose(handlers)` from `jayess:http` returns a handler for `createServer` or `route`. Pass an array of callbacks that accept the request and response. The compiler infers those parameter types for inline callbacks. Stored callbacks must have cycle-safe captures.

The composed handler runs the callbacks in order on the same request and response, waiting for any task a callback returns. It stops once a callback ends the response. A thrown exception propagates to the surrounding dispatch. An empty array produces a handler that takes no action.

Run `node custom-test/http-routing/run.js` to rebuild and run the loopback probe. It verifies that an async setup handler runs before routing and that a later handler is skipped once the route ends the response. The probe prints `42` and saves the executable in `custom-test/http-routing/dist/`.
