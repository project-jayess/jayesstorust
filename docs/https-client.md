# HTTPS client

Use an `https://` URL with `jayess:http.request` or its timeout and cancellation variants. The client uses the platform TLS backend and verifies both the certificate chain and the hostname. With default settings it uses the host's trust roots. [ureq TLS configuration](https://docs.rs/ureq/3.6.0/ureq/#tls)

To use a private CA, pass `tls: { trustAnchors: [caPem] }`, where each string is one PEM certificate. Explicit roots replace the default trust roots for that request. Invalid certificates and handshake failures raise catchable Jayess exceptions. No verification override is exposed.

Run `node custom-test/https-client/run.js` to start a local HTTPS fixture, verify both project modes, and build the probe. The executable takes the HTTPS URL, a CA certificate path, and a second URL whose hostname should fail validation. The fixture certificate and key are dedicated to the loopback probe.
