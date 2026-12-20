# Express routers and route patterns

Use `Router()` to define a group of routes in its own module. Mount the configured router with `app.use(prefix, router)`. A router can mount other routers using the same API.

`users.js`

```js
import { Router } from "jayess:express";
import { get } from "jayess:object";

export function createUsers() {
  const users = Router();
  users.get("/users{/:id}", (req, res) => res.json({ id: get(req.params, "id") }));
  return users;
}
```

`main.js`

```js
import express from "jayess:express";
import { createUsers } from "./users.js";

function main() {
  const app = express();
  app.use("/api", createUsers());
  return app.listen({ port: 3000, maxConcurrentRequests: 64 });
}
```

The mount captures the router's registered layers at that point. Inside the mounted router, `req.baseUrl` is `/api`, `req.url` is relative to that prefix, and `req.originalUrl` preserves the full request target. Prefixes match at segment boundaries.

| Pattern | Examples |
| --- | --- |
| `/users/:id` | `/users/42` captures `id` as `"42"`. |
| `/users{/:id}` or `/users/:id?` | `/users` has no `id` capture. `/users/42` captures `"42"`. |
| `/files/*path` | `/files/images/logo.png` captures `path` as `"images/logo.png"`. |

Parameters use the raw path text. Match optional parameters and wildcards in the final part of a route. Methods and paths are matched in registration order. An unanswered route can give the next matching route a turn by calling `next()` in its final handler. [Middleware and handler chains](express-middleware.md)
