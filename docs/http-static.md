# Static HTTP files

`serveStatic(root, options?)` and its alias `serveFiles` from `jayess:http` return a handler for GET and HEAD requests. Pass it to `createServer` or `route`. Files use [MIME lookup](mime.md) and stream from the opened file.

The `index` option defaults to `index.html`. Set it to an empty string to disable directory index lookup. `cacheControl` optionally sets the `Cache-Control` response header.

The handler opens the root once and resolves file requests relative to that directory using `cap-std`. Unsafe path segments and invalid percent escapes produce `400`, and missing files produce `404`. Query parameters have no effect on file selection. [Capability-relative file opens](https://docs.rs/cap-std/4.0.3/cap_std/fs/struct.Dir.html#method.open)

Run `node custom-test/http-static/run.js` to verify both project modes and run the loopback probe. It prints `42` and saves the executable in `custom-test/http-static/dist/`. Launch the executable from a writable directory.
