# HTTP response shortcuts

Use these `jayess:http` helpers inside an HTTP handler. Each uses the same buffered response mechanism as [`sendText` and `sendBytes`](http-send.md).

- `sendFile(response, filename, options?)` reads a local file synchronously and returns it as response bytes. It uses [MIME lookup](mime.md) when the response and options leave the content type unset. File errors are catchable and leave the response available for another send. The handler chooses the file path.
- `redirect(response, location, status?)` sets the `Location` header and seals the response. The default status is `302`. It also accepts `301`, `303`, `307`, and `308`.
- `notFound(response, message?)` sends a `404` text response with the supplied message or `Not Found`.

Run `node custom-test/http-send/run.js` to verify both compiler modes and run the native loopback probe. It prints `42` and saves the executable in `custom-test/http-send/dist/`. Launch it from a writable working directory.
