# X.509 certificate metadata

`certificateMetadata(certificate)` reads the subject, issuer, hexadecimal serial number, and UTC validity bounds from a certificate returned by [`certificateFromPem`](crypto-pem.md). Use `certificateSubject`, `certificateIssuer`, `certificateSerialNumber`, `certificateValidityStart`, or `certificateValidityEnd` to read one field. An undecodable certificate payload yields null metadata fields.

`certificateValidityAt(certificate, timestamp)` compares the certificate validity bounds against an explicit RFC 3339 timestamp. Both endpoints are inclusive. The returned record contains `valid`, `reason`, `checkedAt` in UTC, and the two validity bounds. Reasons are `valid`, `not-yet-valid`, `expired`, and `unavailable`. Invalid timestamp strings raise a catchable exception.

Validity here is a time-window check. Establishing trust also requires certificate verification. [Rust X.509 time API](https://docs.rs/x509-parser/0.18.1/x509_parser/time/struct.ASN1Time.html)

Use [X.509 chain summaries](crypto-x509-chain.md) to combine fingerprints with inspection metadata for a supplied chain.

Run `node custom-test/crypto-x509/run.js` to compare compiler modes and build the native probe. Run the executable from the repository root so it can read the existing HTTPS certificate fixture. It prints `42` on success.
