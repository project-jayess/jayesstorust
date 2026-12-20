# HTTP cookie text

`parse(header)` from `jayess:cookie` accepts a Cookie header string or `null` and returns a mutable string-valued object. It splits pairs at semicolons and at the first equals sign, trims surrounding whitespace, skips invalid names and segments without an equals sign, and keeps the last value for a repeated name. Empty and null headers produce empty objects.

`serialize(name, value, options)` returns one Set-Cookie header value. Supported options are `path`, `domain`, `maxAge`, `expires`, `httpOnly`, `secure`, and `sameSite`. Use an empty object when no options are needed. `maxAge` takes whole seconds, `expires` takes a preformatted string, and `sameSite` accepts `Strict`, `Lax`, or `None` case-insensitively.

Serialization checks cookie names and rejects control characters and semicolons in values and applicable options. It emits options in a stable order.

Run `node custom-test/cookie/run.js` to verify both compiler modes and build the native probe. It prints `42` and saves the executable in `custom-test/cookie/dist/`.

Run `node custom-test/cookie/run-standalone.js` to build and verify
`parse` and `serialize` through the standalone compiler.

## Using cookies in HTTP handlers

`get(request, name)` reads the Cookie header from a [server request](http-server.md) and returns the last matching value or `null`. `set(response, name, value, options)` serializes a cookie and sets the response's Set-Cookie header. It follows `setHeader` semantics, so a later call replaces that header.

Use the [signed-cookie helpers](http-signed-cookies.md) in `jayess:http` to authenticate cookie values.

Run `node custom-test/http-server/run.js` to verify the helpers over a loopback connection. It saves the executable in `custom-test/http-server/dist/`.
