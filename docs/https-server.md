# HTTPS server

Pass `tls: { certificate, privateKey }` in the options to `jayess:http.createServer`. Both fields take PEM text. The certificate string can contain the server certificate followed by its intermediate certificates. The key must be an unencrypted PKCS#8 or RSA key. Invalid PEM or a rejected TLS configuration raises a catchable Jayess exception during server creation.

The HTTPS server uses the same `dispatch`, `localPort`, and `close` operations as the [HTTP server](http-server.md). Transport uses `tiny_http` with Rustls. Client certificate authentication remains outside this configuration.

Run `node custom-test/https-server/run.js` to verify both project modes and run the loopback probe. It prints `42` and saves the executable in `custom-test/https-server/dist/`. The executable takes the certificate, private key, and CA certificate paths in that order. The probe reuses the HTTPS client fixture files.
