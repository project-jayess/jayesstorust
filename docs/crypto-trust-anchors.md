# Trust-anchor lists

`validateTrustAnchors(anchors)` checks that each item is a normalized certificate container and returns the same array. It checks the certificate label, kind, source, and that the normalized PEM still matches the decoded bytes. An invalid container raises a catchable exception that identifies its zero-based index.

`findTrustAnchorByFingerprint(anchors, fingerprint, algorithm)` validates the entire array and returns the first matching certificate or `null`. It accepts SHA-256, SHA-512, and legacy SHA-1 via the same lowercase algorithm names as [`certificateFingerprint`](crypto-pem.md). Hexadecimal comparison is case-insensitive.

These operations work on the supplied list. X.509 signature, chain, and validity verification are separate operations.

Run `node custom-test/crypto-trust-anchors/run.js` to compare compiler modes and build the native probe. The executable under `custom-test/crypto-trust-anchors/dist/` prints `42`.
