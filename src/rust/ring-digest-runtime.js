export const digestAlgorithms = { sha1: "SHA1_FOR_LEGACY_USE_ONLY", sha256: "SHA256", sha512: "SHA512" };

export const ringDigestRuntime = `
fn ring_digest_algorithm(name: &str) -> Option<&'static jayess_ring::digest::Algorithm> {
    use jayess_ring::digest;
    match name {
        "sha1" => Some(&digest::${digestAlgorithms.sha1}),
        "sha256" => Some(&digest::${digestAlgorithms.sha256}),
        "sha512" => Some(&digest::${digestAlgorithms.sha512}),
        _ => None,
    }
}
`;
