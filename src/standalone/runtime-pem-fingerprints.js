import { encodingExpression } from "../rust/encoding-expression.js";

export function runtimePemFingerprints() {
  const hex = encodingExpression("hexEncode", "", "", "");
  return `
pub(super) fn certificate_algorithm(name: &str, operation: &str) -> &'static digest::Algorithm {
    ring_digest_algorithm(name).unwrap_or_else(|| fault(&format!("crypto.{operation}: unsupported digest algorithm")))
}

pub(super) fn certificate_digest(der: &[u8], algorithm: &'static digest::Algorithm) -> String {
    let digest = digest::digest(algorithm, der);
    let input = digest.as_ref();
    ${hex}
}

pub fn crypto_certificateFingerprint(args: Vec<V>) -> V {
    let invalid = "crypto.certificateFingerprint: invalid PEM container";
    with_pem(&args[0], invalid, |view| {
        if !view.is_certificate() { fault(invalid); }
        let algorithm = certificate_algorithm(text(&args[1]), "certificateFingerprint");
        V::text(certificate_digest(view.der, algorithm))
    })
}

pub fn crypto_findTrustAnchorByFingerprint(args: Vec<V>) -> V {
    let operation = "findTrustAnchorByFingerprint";
    let algorithm = certificate_algorithm(text(&args[2]), operation);
    let fingerprint = text(&args[1]);
    with_items(&args[0], |items| {
        let mut found = None;
        for (index, item) in items.iter().enumerate() {
            let invalid = format!("crypto.{operation}: invalid certificate container at index {index}");
            let matches = with_pem(item, &invalid, |view| {
                if !view.is_anchor() { fault(&invalid); }
                found.is_none() && certificate_digest(view.der, algorithm).eq_ignore_ascii_case(fingerprint)
            });
            if matches { found = Some(item.clone()); }
        }
        found.unwrap_or(V::Null)
    })
}
`;
}
