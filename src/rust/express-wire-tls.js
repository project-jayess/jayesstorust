export const expressWireTls = `
fn express_tls(certificate: &[u8], private_key: &[u8]) -> std::io::Result<jayess_express_tls::TlsAcceptor> {
    use jayess_express_tls::rustls::{self, pki_types::*};
    let certificates = jayess_rustls_pemfile::certs(&mut &certificate[..])?.into_iter().map(CertificateDer::from).collect();
    let key = if let Some(key) = jayess_rustls_pemfile::pkcs8_private_keys(&mut &private_key[..])?.into_iter().next() {
        PrivateKeyDer::Pkcs8(PrivatePkcs8KeyDer::from(key))
    } else {
        let key = jayess_rustls_pemfile::rsa_private_keys(&mut &private_key[..])?.into_iter().next()
            .ok_or_else(|| std::io::Error::other("expected an unencrypted PKCS#8 or RSA private key"))?;
        PrivateKeyDer::Pkcs1(PrivatePkcs1KeyDer::from(key))
    };
    let config = rustls::ServerConfig::builder_with_provider(std::sync::Arc::new(rustls::crypto::ring::default_provider()))
        .with_safe_default_protocol_versions().map_err(std::io::Error::other)?
        .with_no_client_auth().with_single_cert(certificates, key).map_err(std::io::Error::other)?;
    Ok(jayess_express_tls::TlsAcceptor::from(std::sync::Arc::new(config)))
}
`;
