# X.509 chain summaries

`certificateVerificationMetadata(certificate, algorithm)` returns a certificate’s container kind, source, and label alongside the chosen algorithm, hexadecimal fingerprint, and [parsed X.509 fields](crypto-x509.md). It accepts `"sha256"`, `"sha512"`, and legacy `"sha1"`.

`certificateChainMetadata(certificates, algorithm)` returns an object with `algorithm`, `certificates`, `verified: false`, and `verification: "metadata-only"`. The `certificates` sequence contains one metadata record per input certificate in the supplied order. The summary is for inspection and diagnostics. Establishing trust requires independent signature and chain validation.

Run `node custom-test/crypto-x509-chain/run.js` to compare compiler modes and build the native probe. Run the executable from the repository root so it can read the existing HTTPS fixtures. It prints `42` on success.
