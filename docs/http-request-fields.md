# HTTP server request helpers

These `jayess:http` helpers accept the request passed to an [HTTP server handler](http-server.md).

- `method(request)` returns the request method. `url(request)` and `path(request)` return the raw request target. `pathname(request)` returns the part before the query.
- `headers(request)` returns the lowercase header map. `header(request, name)` looks up a header case-insensitively and returns `null` when absent.
- `query(request)` returns the [decoded query object](querystring.md). `queryParam(request, name)` returns one decoded value or `null`. Repeated decoded keys keep the last value.
- `params(request)` returns the path parameters attached by [routing](http-routing.md), or an empty object before routing.
- `body(request)` returns the buffered byte handle. `bodyBytes(request, options?)` and `collectBody(request, options?)` return that handle with an optional `maxBytes` check. `bodyText(request, options?)` applies the same check before UTF-8 decoding.

The optional `maxBytes` must be a nonnegative whole number. Bodies above the limit and invalid UTF-8 raise catchable Jayess exceptions. The server's own body limit still applies before the handler runs.

Run `node custom-test/http-server/run.js` to verify the helpers over loopback in both compiler modes. The probe prints `42` and saves the executable in `custom-test/http-server/dist/`.
