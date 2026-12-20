# Standalone TCP, HTTP, and HTTPS

`jayess:net` uses Rust TCP sockets and runs with no Cargo dependencies.
Connection controls apply a timeout and cancellation to the wait. A socket
returned after a cancelled OS call is dropped. Reads and writes share the
local scheduler, and listener callbacks run on its thread. Set
`{ scheduled: true }` to dispatch a ready connection from `timers.runNext()`
or while the scheduler is otherwise servicing callbacks.
[Connection controls](tcp-connect-control.md) · [TCP listeners](tcp-listener.md)

`jayess:http` uses the pinned Ureq client and Tiny HTTP server. The client
supports TLS verification, explicit trust anchors, buffered responses,
timeouts, and cancellation. Servers handle one request per `dispatch` task.
Awaiting the task lets other local tasks run while the request body or
response moves through the transport. Server options set the body limit
and, for HTTPS, the certificate and private key.
[HTTP client](http-client.md) · [HTTP server](http-server.md) · [HTTPS server](https-server.md)

Handlers can compose middleware and routes, set cookies, and stream replies
from buffers, readers, or async producers. `serveStatic` resolves files
relative to its configured directory. Signed session operations use Ring.
The generated Cargo project adds those dependencies when the corresponding
members are used.
[HTTP routing](http-routing.md) · [Signed cookies](http-signed-cookies.md) · [Streaming](http-streaming.md)

`jayess:express` also works with the standalone compiler. It provides route registration, middleware, and an automatic request loop. [Express-style servers](express.md)

## Run loopback probes

```powershell
node custom-test/standalone-compiler/run-host.js --packed tcp-scheduled-listener http-scheduled-client https-server
.\custom-test\http-scheduled-client\dist\http_scheduled_client_standalone.exe
```

The HTTPS probe takes the certificate, private key, and trust anchor paths
as arguments when launched directly from the project root.

```powershell
$fixtures = Resolve-Path ./custom-test/https-client/fixtures
.\custom-test\https-server\dist\https_server_standalone.exe `
  "$fixtures/server.pem" "$fixtures/server-key.pem" "$fixtures/ca.pem"
```
