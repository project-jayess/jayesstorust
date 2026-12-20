# Express-style HTTP servers

`jayess:express` registers routes and handles the request loop for a native Jayess app. Use `transpileFile()` to generate its Rust project or `compileFile()` to build the server. The same API works with the standalone compiler.

```js
import express, { bodyJson } from "jayess:express";
import { get } from "jayess:object";

function main() {
  const app = express();

  app.get("/", (req, res) => res.send("Hello from Jayess"));
  app.get("/users/:id", (req, res) => res.json({ id: get(req.params, "id") }));
  app.post("/echo", (req, res) => {
    res.status(201);
    res.json(bodyJson(req));
  });

  return app.listen(3000);
}
```

Open `http://127.0.0.1:3000/` after starting the executable.

## Routes and middleware

- Register `app.get`, `app.post`, `app.put`, `app.patch`, `app.delete`, `app.head`, or `app.options` with a path and one or more handlers. Use `app.route(method, path, handler)` for other methods. Split a larger application into routers mounted at path prefixes. [Routers and route patterns](express-routing.md)
- Register middleware with `app.use(handler)` or `app.use(prefix, handler)`. Use `app.onError(handler)` to customize error responses. Handlers can be asynchronous. [Middleware and body parsing](express-middleware.md)
- `req.query` holds decoded query fields and `req.get(name)` reads a header case-insensitively. Use `bodyJson(req)` to parse a JSON body on demand. [HTTP request fields](http-request-fields.md)

## Responses and listening

| Method | Behavior |
| --- | --- |
| `res.status(code)` | Set the HTTP status and return the response for chaining. |
| `res.set(name, value)` | Set a response header and return the response for chaining. |
| `res.send(value)` | Send text or bytes and finish the response. |
| `res.json(value)` | Send JSON and finish the response. |
| `res.end()` | Finish the response with an empty body. |
| `res.redirect(location)` or `res.redirect(status, location)` | Redirect with status `302` by default. |
| `res.sendFile(filename)` | Send an application-selected file with its inferred content type. |
| `res.stream(source, options?)` and `res.streamText(source, options?)` | Send bytes or text incrementally. [Uploads and streams](express-streams.md) |

Call `app.listen(port)` after registering handlers. It binds to `127.0.0.1` by default and runs until it closes. Use the second argument as a synchronous `(port, stop)` callback to manage the listener. [Deadlines and graceful shutdown](express-lifecycle.md)

Pass an options object for `host`, `port`, `maxBodyBytes`, `maxConcurrentRequests`, and `tls`. The body limit defaults to 1 MiB. Up to 32 requests can overlap by default across body receipt, handlers, and response streams. Set `maxConcurrentRequests` to a whole number from 1 to 1024. Handlers share the application's scheduler, so synchronous work holds up other handlers. [HTTP server options](http-server.md) · [TLS configuration](https-server.md) · [Deadlines and disconnects](express-lifecycle.md)

Run `node custom-test/express/run.js` to build and verify the demo in `custom-test/express/dist/`. Keep the `public` directory beside the executable. The demo covers nested routers, sessions, request-local state, streamed responses, file uploads, receive deadlines, disconnects, and shutdown.
