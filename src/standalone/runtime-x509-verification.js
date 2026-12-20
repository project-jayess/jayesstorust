export const runtimeX509Verification = `
use super::ring_runtime::{certificate_algorithm, certificate_digest};

fn x509_verification(value: &V, operation: &str, name: &str, algorithm: &'static jayess_ring::digest::Algorithm) -> V {
    with_x509(value, operation, |info, view| {
        let mut fields = vec![("kind", V::text(view.kind)), ("source", V::text(view.source)),
            ("label", V::text(view.label)), ("algorithm", V::text(name)),
            ("fingerprint", V::text(certificate_digest(view.der, algorithm)))];
        fields.extend(x509_fields(&info));
        V::record(fields)
    })
}

pub fn crypto_certificateVerificationMetadata(args: Vec<V>) -> V {
    let operation = "certificateVerificationMetadata";
    let name = text(&args[1]);
    let algorithm = certificate_algorithm(name, operation);
    x509_verification(&args[0], operation, name, algorithm)
}

pub fn crypto_certificateChainMetadata(args: Vec<V>) -> V {
    let operation = "certificateChainMetadata";
    let name = text(&args[1]);
    let algorithm = certificate_algorithm(name, operation);
    let certificates = with_items(&args[0], |items| items.iter().map(|value|
        x509_verification(value, operation, name, algorithm)).collect());
    V::record(vec![("verified", V::Bool(false)), ("verification", V::text("metadata-only")),
        ("algorithm", V::text(name)), ("certificates", V::sequence(certificates))])
}
`;
