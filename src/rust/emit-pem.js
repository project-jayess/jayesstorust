import { emitThrow } from "./emit-exceptions.js";
import { emitAggregate } from "./emit-object.js";
import { emitPemBlocks } from "./emit-pem-blocks.js";
import { emitCertificateAlgorithm, emitCertificateHex, emitTrustAnchors } from "./emit-trust-anchors.js";
import { pemChecks } from "./pem-runtime.js";

export function emitPem(operation, args, [type]) {
  const name = operation.slice("crypto.pem.".length);
  if (["validateTrustAnchors", "findTrustAnchorByFingerprint"].includes(name)) return emitTrustAnchors(name, args, type);
  const [input, algorithm] = args;
  if (name.endsWith("FromPem")) return emitPemBlocks(name, input);
  const invalid = emitThrow(`"crypto.${name}: invalid PEM container"`);
  if (name === "certificateFingerprint") {
    return `{
      ${pemChecks}
      let value = ${input};
      let algorithm = ${algorithm};
      let value = value.borrow();
      let der = value.4.borrow();
      if !pem_certificate(&value.0, &value.1, &value.2, &der) { ${invalid} }
      let algorithm = ${emitCertificateAlgorithm(name)};
      ${emitCertificateHex("&der")}
    }`;
  }
  const result = {
    privateKeyMetadata: emitAggregate(["std::rc::Rc::<str>::from(kind)", "length"]),
    privateKeyKind: "std::rc::Rc::<str>::from(kind)",
    privateKeyEncodedLength: "length",
  }[name];
  return `{
    ${pemChecks}
    let value = ${input};
    let value = value.borrow();
    let length = value.4.borrow().len() as f64;
    if value.0.as_ref() != "privateKey" || value.1.as_ref() != "pem" || length == 0.0 { ${invalid} }
    let kind = pem_key_kind(&value.2).unwrap_or_else(|| { ${invalid} });
    ${result}
  }`;
}
