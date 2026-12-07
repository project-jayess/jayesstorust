# PEM containers

`certificateFromPem(text)` reads one `CERTIFICATE` block. `trustAnchorsFromPem(text)` reads one or more certificate blocks in input order. `privateKeyFromPem(text)` reads one `PRIVATE KEY`, `RSA PRIVATE KEY`, or `EC PRIVATE KEY` block. All three check the block delimiters and Base64 payload.

Each container has a `kind`, `source`, `label`, normalized `pem` text, and decoded `bytes`. The source is `"pem"`. Normalization uses LF line endings and wraps the Base64 at 64 characters. The bytes are exposed directly through the Jayess byte-buffer API.

`certificateFingerprint(certificate, algorithm)` hashes the decoded bytes and returns lowercase hexadecimal text. It accepts `"sha256"`, `"sha512"`, and legacy `"sha1"`. `privateKeyMetadata(key)` reports the format indicated by the label and the byte count. `privateKeyKind(key)` and `privateKeyEncodedLength(key)` return those fields individually.

These helpers operate at the container level. A successful parse establishes valid PEM framing and Base64. See [X.509 metadata](crypto-x509.md) for certificate inspection and explicit-time checks, and [trust-anchor lists](crypto-trust-anchors.md) for container validation and fingerprint lookup.

Run `node custom-test/crypto-pem/run.js` to compare compiler modes and build the native probe. The executable under `custom-test/crypto-pem/dist/` prints `42`.
