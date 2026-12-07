import { base64Decode } from "./emit-base64.js";
import { emitBytesValue } from "./emit-byte-ranges.js";
import { emitThrow } from "./emit-exceptions.js";
import { emitAggregate } from "./emit-object.js";
import { stringLiteral } from "./value-types.js";
import { normalizePem } from "./emit-pem-normalize.js";

export function emitPemBlocks(name, input) {
  const fail = (message) => emitThrow(`"crypto.${name}: ${message}"`);
  const privateKey = name === "privateKeyFromPem";
  const many = name === "trustAnchorsFromPem";
  const validLabel = privateKey ? 'matches!(label, "PRIVATE KEY" | "RSA PRIVATE KEY" | "EC PRIVATE KEY")'
    : 'label == "CERTIFICATE"';
  const container = emitAggregate([
    stringLiteral(privateKey ? "privateKey" : "certificate"), stringLiteral("pem"), "std::rc::Rc::<str>::from(label)",
    "std::rc::Rc::<str>::from(pem)", emitBytesValue("der"),
  ]);
  return `{
    ${normalizePem}
    let input = ${input};
    let mut lines = input.lines().map(str::trim).filter(|line| !line.is_empty());
    let mut blocks = Vec::new();
    while let Some(header) = lines.next() {
      let Some(label) = header.strip_prefix("-----BEGIN ").and_then(|text| text.strip_suffix("-----")) else {
        ${fail("expected a PEM block header")}
      };
      if !(${validLabel}) { ${fail("unsupported PEM label")} }
      let footer = format!("-----END {}-----", label);
      let mut encoded = String::new();
      loop {
        match lines.next() {
          Some(line) if line == footer => break,
          Some(line) if !line.starts_with('-') => encoded.push_str(line),
          _ => { ${fail("missing or mismatched PEM footer")} }
        }
      }
      let der = ${base64Decode("encoded", fail("invalid PEM base64"))};
      if der.is_empty() { ${fail("empty PEM payload")} }
      let pem = normalize_pem(label, &der);
      blocks.push(${container});
    }
    ${many ? `if blocks.is_empty() { ${fail("expected at least one certificate")} }
      std::rc::Rc::new(blocks)`
      : `if blocks.len() != 1 { ${fail("expected exactly one PEM block")} }
      blocks.pop().unwrap()`}
  }`;
}
