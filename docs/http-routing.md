# HTTP routing

Use `route(method, path, handler)` from `jayess:http` to create a route. Pass an array of routes to `router(routes)` in matching order. Handlers take the request and response, and can return a task.

`match(router, request)` returns the first matching route or `null`. Matching is case-sensitive and compares the request method and pathname. A segment such as `:id` captures one nonempty segment as it appears in the request target. The query string stays available through the request helpers.

`handle(router, request, response)` invokes the first matching handler and waits for any task it returns. The handler can read captures through `params(request)`. If no route matches, `handle` sends a `404` response.

Run `node custom-test/http-routing/run.js` to verify both project modes and rebuild the loopback probe. It prints `42` and saves the executable in `custom-test/http-routing/dist/`.

Use [handler composition](http-compose.md) to run shared logic before a router.
