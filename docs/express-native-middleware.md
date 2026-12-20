# Native Express middleware

`req.locals` is a request-scoped store shared by middleware, routes, and error handlers. Use `set`, `get`, `has`, and `delete` with string keys. `set` accepts JSON-compatible Jayess values. `get` returns a `jayess:json` value or `null` for a missing key. [JSON accessors](json-parse.md)

```js
import express, { cors, rateLimit, requestLog, session } from "jayess:express";

function main() {
  const app = express();
  app.use(requestLog());
  app.use("/api", cors({ origin: "https://example.test", credentials: true }));
  app.use("/api", rateLimit({ requests: 60, windowMillis: 60000 }));
  app.use("/api", session({ maxAgeSeconds: 1800 }));

  app.use((req, res) => { req.locals.set("client", req.get("X-Client") ?? "anonymous"); });
  app.get("/api/info", (req, res) => res.status(200).json({ client: req.locals.get("client") }));
  return app.listen(3000);
}
```

| Middleware | Behavior |
| --- | --- |
| `cors(options?)` | Set CORS headers and answer preflight requests. Options are `origin`, `methods`, `headers`, and `credentials`. `origin` defaults to `*`. Credentials require a specific origin. |
| `requestLog()` | Write the method, path, status, and dispatch duration to stderr. |
| `rateLimit(options?)` | Apply a fixed window per TCP peer address, with `429` and `Retry-After` when the limit is reached. Defaults are 60 `requests`, a `windowMillis` of 60000, and `maxClients` of 4096. |
| `session(options?)` | Add `req.session` for matched requests. Defaults are `cookieName` of `jayess.sid`, `maxAgeSeconds` of 1800, and `maxSessions` of 4096. |

The session store lives in the server process. A session cookie uses a random ID, `HttpOnly`, and `SameSite=Lax`. HTTPS adds `Secure` automatically. Set `secure: true` when TLS is terminated by a reverse proxy. Session responses use `Cache-Control: private, no-store`.

`req.session` has the same data methods as `req.locals`. Use `regenerate()` to rotate its ID and `destroy()` to clear it. Session IDs expire after their configured lifetime. Each process has its own session and rate limit stores.
