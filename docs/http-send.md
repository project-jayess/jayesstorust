# Buffered HTTP response helpers

Use `sendText(response, text, options?)`, `sendBytes(response, bytes, options?)`, or `sendJson(response, value, options?)` inside a `jayess:http` handler. Each appends its body to the response buffer and seals the response for dispatch. `sendJson` uses the same serialization rules as `jayess:json.stringify`.

The optional record accepts `status`, a string-valued `headers` object, and `contentType`. An explicit `contentType` overrides the header. If the response has no content type, the helper supplies `text/plain; charset=utf-8`, `application/octet-stream`, or `application/json` respectively. An invalid option or body raises an exception before changing the response.

Run `node custom-test/http-server/run.js` to verify both compiler modes and run the loopback probe. It prints `42` and saves the executable in `custom-test/http-server/dist/`.

See [response shortcuts](http-response-shortcuts.md) for files, redirects, and 404 responses.
