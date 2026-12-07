import { pemContainer } from "../stdlib/pem.js";
import { iterationPlan } from "../semantic/check-iteration.js";
import { emitBytesValue } from "./emit-byte-ranges.js";
import { digestAlgorithms } from "./emit-digests.js";
import { emitEncoding } from "./emit-encoding.js";
import { emitThrow } from "./emit-exceptions.js";
import { normalizePem } from "./emit-pem-normalize.js";
import { emitValueIterator } from "./emit-value-iterator.js";
import { rustType } from "./value-types.js";

export function emitCertificateAlgorithm(name) {
  const choices = Object.entries(digestAlgorithms).map(([key, symbol]) =>
    `"${key}" => &jayess_ring::digest::${symbol},`).join("\n");
  return `match algorithm.as_ref() {
    ${choices}
    _ => { ${emitThrow(`"crypto.${name}: unsupported digest algorithm"`)} }
  }`;
}

export const emitCertificateHex = (bytes) => emitEncoding("encoding.hexEncode",
  emitBytesValue(`jayess_ring::digest::digest(algorithm, ${bytes}).as_ref().to_vec()`));

export function emitTrustAnchors(name, [input, fingerprint, algorithm], type) {
  const lookup = fingerprint !== undefined;
  const plan = iterationPlan("of", type);
  const items = plan.iteration.types?.length === 0
    ? `std::iter::empty::<${rustType(pemContainer)}>()`
    : emitValueIterator("items", plan.iteration, plan.element);
  const invalid = emitThrow(`format!("crypto.${name}: invalid certificate container at index {}", index)`);
  return `{
    let anchors = ${input};
    let items = anchors.clone();
    ${normalizePem}
    ${lookup ? `let fingerprint = ${fingerprint};
      let algorithm = ${algorithm};
      let algorithm = ${emitCertificateAlgorithm(name)};
      let mut matched = None;` : ""}
    for (index, anchor) in (${items}).enumerate() {
      let value = anchor.borrow();
      let der = value.4.borrow();
      if value.0.as_ref() != "certificate" || value.1.as_ref() != "pem" ||
          value.2.as_ref() != "CERTIFICATE" || der.is_empty() ||
          value.3.as_ref() != normalize_pem("CERTIFICATE", &der) { ${invalid} }
      ${lookup ? `
      if matched.is_none() && ${emitCertificateHex("&der")}.eq_ignore_ascii_case(&fingerprint) {
        matched = Some(anchor.clone());
      }` : ""}
    }
    ${lookup ? "matched" : "anchors"}
  }`;
}
