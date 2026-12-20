# Express middleware and body parsing

Register a handler globally with `app.use(handler)` or scope it to a URL prefix with `app.use(prefix, handler)`. Routers support the same calls. Two-argument middleware continues automatically when it leaves the response open. A handler that accepts `next` continues after it calls `next()` and returns or finishes awaiting.

Pass multiple handlers to a route to run them in order. Sending a response stops the chain. A regular request with no response receives `404`.

```js
import express, { json, urlencoded, serveStatic } from "jayess:express";

function main() {
  const app = express();
  app.use(json());
  app.use(urlencoded());
  app.use("/assets", serveStatic("./public"));

  app.post("/echo", (req, res, next) => {
    res.set("X-Route", "echo");
    next();
  }, (req, res) => res.json(req.parsedBody));

  app.onError((message, req, res) => res.json({ error: "Request failed" }));
  return app.listen(3000);
}
```

The body parsers check `Content-Type` and put the decoded value in `req.parsedBody`. JSON values and form fields use the `jayess:json` value model. `req.body` remains the raw bytes. Malformed input gets status `400`, and input over the server body limit gets `413`. [JSON values](json-parse.md)

Register `onError((message, req, res) => ...)` after the routes or middleware it handles. A thrown handler gets status `500`. The error handler receives the prepared status and can set its own status, headers, and body. An optional fourth parameter lets it call `next()` to reach later error handlers.

`serveStatic(directory, options?)` streams files relative to a directory. Scoped middleware removes its mount prefix before selecting a file, so `/assets/logo.png` looks for `logo.png` in `./public` in the example. Missing files pass through to later handlers. Use `index` and `cacheControl` to configure the directory. [Static file options](http-static.md)

Use `req.locals` to pass data between handlers for one request. Built-in CORS, request logging, rate limiting, and sessions are available as middleware factories. [Native Express middleware](express-native-middleware.md)
