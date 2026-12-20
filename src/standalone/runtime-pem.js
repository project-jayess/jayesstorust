import { join } from "jayess:array";
import { pemRuntime } from "../rust/pem-runtime.js";
import { runtimePemView } from "./runtime-pem-view.js";

export function runtimePem() {
  return join([pemRuntime, runtimePemView, `
fn pem_record(kind: &str, block: PemBlock) -> V {
    V::record(vec![("kind", V::text(kind)), ("source", V::text("pem")), ("label", V::text(block.label)),
        ("pem", V::text(block.pem)), ("bytes", V::bytes(block.der))])
}

fn pem_read(input: &V, private_key: bool, many: bool, operation: &str) -> Vec<PemBlock> {
    pem_blocks(text(input), private_key, many).unwrap_or_else(|message| fault(&format!("crypto.{operation}: {message}")))
}

pub fn crypto_certificateFromPem(args: Vec<V>) -> V {
    let block = pem_read(&args[0], false, false, "certificateFromPem").pop().unwrap();
    pem_record("certificate", block)
}

pub fn crypto_privateKeyFromPem(args: Vec<V>) -> V {
    let block = pem_read(&args[0], true, false, "privateKeyFromPem").pop().unwrap();
    pem_record("privateKey", block)
}

pub fn crypto_trustAnchorsFromPem(args: Vec<V>) -> V {
    V::sequence(pem_read(&args[0], false, true, "trustAnchorsFromPem").into_iter()
        .map(|block| pem_record("certificate", block)).collect())
}

fn pem_key_metadata(value: &V, operation: &str) -> (&'static str, f64) {
    let invalid = format!("crypto.{operation}: invalid PEM container");
    with_pem(value, &invalid, |view| {
        if view.kind != "privateKey" || view.source != "pem" || view.der.is_empty() { fault(&invalid); }
        let kind = pem_key_kind(view.label).unwrap_or_else(|| fault(&invalid));
        (kind, view.der.len() as f64)
    })
}

pub fn crypto_privateKeyKind(args: Vec<V>) -> V { V::text(pem_key_metadata(&args[0], "privateKeyKind").0) }
pub fn crypto_privateKeyEncodedLength(args: Vec<V>) -> V { V::Number(pem_key_metadata(&args[0], "privateKeyEncodedLength").1) }
pub fn crypto_privateKeyMetadata(args: Vec<V>) -> V {
    let (kind, length) = pem_key_metadata(&args[0], "privateKeyMetadata");
    V::record(vec![("kind", V::text(kind)), ("encodedLength", V::Number(length))])
}

pub fn crypto_validateTrustAnchors(args: Vec<V>) -> V {
    with_items(&args[0], |items| {
        for (index, item) in items.iter().enumerate() {
            let invalid = format!("crypto.validateTrustAnchors: invalid certificate container at index {index}");
            if !with_pem(item, &invalid, |view| view.is_anchor()) { fault(&invalid); }
        }
    });
    args[0].clone()
}
`], "");
}
