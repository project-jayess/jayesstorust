import { base64Decoding } from "./base64-decoding.js";
import { normalizePem } from "./emit-pem-normalize.js";

export const pemChecks = `
fn pem_certificate(kind: &str, source: &str, label: &str, der: &[u8]) -> bool {
    kind == "certificate" && source == "pem" && label == "CERTIFICATE" && !der.is_empty()
}

fn pem_key_kind(label: &str) -> Option<&'static str> {
    match label {
        "PRIVATE KEY" => Some("pkcs8"),
        "RSA PRIVATE KEY" => Some("rsa"),
        "EC PRIVATE KEY" => Some("ec"),
        _ => None,
    }
}
`;

export const pemRuntime = `
${base64Decoding}
${normalizePem}
${pemChecks}

struct PemBlock {
    label: String,
    pem: String,
    der: Vec<u8>,
}

fn pem_blocks(input: &str, private_key: bool, many: bool) -> Result<Vec<PemBlock>, &'static str> {
    let mut lines = input.lines().map(str::trim).filter(|line| !line.is_empty());
    let mut blocks = Vec::new();
    while let Some(header) = lines.next() {
        let label = header.strip_prefix("-----BEGIN ").and_then(|text| text.strip_suffix("-----"))
            .ok_or("expected a PEM block header")?;
        let supported = if private_key { pem_key_kind(label).is_some() } else { label == "CERTIFICATE" };
        if !supported { return Err("unsupported PEM label"); }
        let footer = format!("-----END {label}-----");
        let mut encoded = String::new();
        loop {
            match lines.next() {
                Some(line) if line == footer => break,
                Some(line) if !line.starts_with('-') => encoded.push_str(line),
                _ => return Err("missing or mismatched PEM footer"),
            }
        }
        let der = base64_decode_text(&encoded).map_err(|_| "invalid PEM base64")?;
        if der.is_empty() { return Err("empty PEM payload"); }
        blocks.push(PemBlock { label: label.to_owned(), pem: normalize_pem(label, &der), der });
    }
    if many && blocks.is_empty() { return Err("expected at least one certificate"); }
    if !many && blocks.len() != 1 { return Err("expected exactly one PEM block"); }
    Ok(blocks)
}
`;
