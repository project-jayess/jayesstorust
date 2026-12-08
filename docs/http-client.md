# HTTP client

`request(options)` from `jayess:http` returns a task for an HTTP or [HTTPS request](https-client.md). The options record requires `url` and accepts `method`, `headers`, `body`, `timeoutMillis`, and `tls`. The method defaults to GET. Headers are string-valued objects. Request bodies accept strings or `jayess:bytes`; `textBody` and `bytesBody` pass those through, and `jsonBody` serializes a JSON-compatible value.

Consume the request with `await` or `waitSync`. A positive whole `timeoutMillis` sets the overall request budget, including reading the response body. The response includes `statusCode`, lowercase `headers`, and buffered `body` bytes. HTTP error statuses are returned as responses. Network, protocol, and response decoding errors raise catchable Jayess exceptions. Use `text(response)`, `bytes(response)`, or `json(response)` to read the body.

The client uses a pinned Rust `ureq` dependency. Use `transpileFile()` to generate the Cargo project without building or `compileFile()` to build it. The client uses direct connections and returns redirects as responses. See [HTTP request controls](http-client-controls.md) for timeout and cancellation helpers.

Consuming a request task starts the transport on a native worker and
[dispatches due timer callbacks](http-scheduled-client.md) on the waiting thread.

Run `node custom-test/http-client/run.js` to verify both project modes. The native probe serves a chunked JSON response over loopback and prints `42`. The executable is saved in `custom-test/http-client/dist/`.
