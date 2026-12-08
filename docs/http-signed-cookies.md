# Signed HTTP cookies

Import `signSession`, `verifySession`, `getSignedCookie`, and
`setSignedCookie` from `jayess:http`.

- `signSession(value, secret)` returns `value.signature`. The signature
  is a lowercase hexadecimal HMAC-SHA-256 tag over the value's UTF-8 bytes.
- `verifySession(signedValue, secret)` returns the original value or
  `null` for a missing, malformed, or mismatched signature. It uses
  constant-time tag verification. [ring HMAC verification](https://docs.rs/ring/0.17.14/ring/hmac/fn.verify.html)
- `getSignedCookie(request, name, secret)` reads and verifies the last
  matching Cookie value using the [cookie parser](cookie.md).
- `setSignedCookie(reply, name, value, secret, options)` signs the value
  and sets the Set-Cookie header using the regular [cookie options](cookie.md).

```js
import { end, getSignedCookie, setSignedCookie } from "jayess:http";

function handleSession(request, reply, secret) {
  const session = getSignedCookie(request, "session", secret);
  if (session !== null) {
    setSignedCookie(reply, "session", session, secret, {
      path: "/", httpOnly: true, secure: true, sameSite: "Lax",
    });
  }
  end(reply, session === null ? "no session" : "session verified");
}
```

Secrets must be non-empty strings. Signing requires a non-empty value
without dots or semicolons. `setSignedCookie` also checks that the value
uses the ASCII characters allowed in a cookie. [RFC 6265 cookie syntax](https://www.rfc-editor.org/rfc/rfc6265#section-4.1.1)

The value remains readable. Only the value is signed, and the application
owns session expiry and revocation. Cookie options control how the
browser handles the header.

`transpileFile()` writes the pinned `ring` dependency when a signed
cookie operation is reachable. Run
`node custom-test/http-signed-cookies/run.js` to compare both compiler
modes and exercise the helpers over loopback. The executable in
`custom-test/http-signed-cookies/dist/` prints `42`.
