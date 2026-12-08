# Plain HTTP server

`createServer(handler, options?)` from `jayess:http` binds a server. Defaults are host `127.0.0.1`, port `0`, and a `maxBodyBytes` limit of 1 MiB. Use `localPort(server)` to read the bound port and `close(server)` to release the listener.

`dispatch(server)` returns a task that processes one request when consumed with `await` or `waitSync`. The handler receives a request with `method`, `url`, lowercase `headers`, and buffered `body` bytes, plus a response handle. Dispatch waits for a task returned by the handler. Requests exceeding the configured body limit receive status `413` before the handler runs.

See [listener state, reply status, and scheduled waits](http-server-lifecycle.md) for inspecting handles and closing a listener from a timer while dispatch is waiting.

Use the [request helpers](http-request-fields.md) to inspect headers, decode query parameters, or apply a smaller body limit in a handler.

`setStatus(response, code)` sets the final status, which defaults to `200`. `setHeader(response, name, value)` replaces a header. The transport manages response framing. `write(response, body)` appends text or bytes and `end(response, body?)` seals the response. Dispatch sends the buffered response when the handler completes. If the handler throws, dispatch attempts to send status `500` before propagating the exception.

Use [`sendText`, `sendBytes`, or `sendJson`](http-send.md) to set response metadata and finish a buffered response in one call.

Use [`serveStatic` or `serveFiles`](http-static.md) to serve files from a directory.

Use [`jayess:cookie`](cookie.md#using-cookies-in-http-handlers) to read request cookies and set the response cookie header. See [routing](http-routing.md) to dispatch requests by method and pathname, [HTTPS server configuration](https-server.md) to serve over TLS, and [streaming responses](http-streaming.md) to send files, text, or byte buffers incrementally. Automatic callback scheduling remains open. [Rust HTTP server dependency](https://docs.rs/tiny_http/0.12.0/tiny_http/)

To authenticate a request cookie or sign a response cookie, use the [signed HTTP cookie helpers](http-signed-cookies.md).

Run `node custom-test/http-server/run.js` to verify both project modes and build the native loopback probe. It prints `42` and saves the executable in `custom-test/http-server/dist/`.
