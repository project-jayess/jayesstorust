import { iterationPlan } from "../semantic/check-iteration.js";
import { verificationMetadata } from "../stdlib/x509.js";
import { emitAggregate } from "./emit-object.js";
import { emitCertificateAlgorithm, emitCertificateHex } from "./emit-trust-anchors.js";
import { emitValueIterator } from "./emit-value-iterator.js";
import { emitX509Record, x509Fields } from "./emit-x509.js";
import { rustType, stringLiteral } from "./value-types.js";

export function emitX509Verification(name, [input, algorithm], [type]) {
  const parseAlgorithm = `let algorithm = ${algorithm}; let selected = ${emitCertificateAlgorithm(name)};`;
  const record = emitAggregate([
    "input.0.clone()", "input.1.clone()", "input.2.clone()", "algorithm.clone()", "fingerprint",
    ...x509Fields,
  ]);
  const body = `
    let fingerprint = {
      let algorithm = selected;
      ${emitCertificateHex("&der")}
    };
    ${record}
  `;
  if (name === "certificateVerificationMetadata") return emitX509Record(name, input, body, parseAlgorithm);
  const plan = iterationPlan("of", type);
  const items = plan.iteration.types?.length === 0 ? ""
    : emitValueIterator("source", plan.iteration, plan.element);
  const collect = items
    ? `(${items}).map(|item| ${emitX509Record(name, "item", body)}).collect()`
    : "Vec::new()";
  return `{
    let source = ${input};
    ${parseAlgorithm}
    let certificates: Vec<${rustType(verificationMetadata)}> = ${collect};
    ${emitAggregate(["false", stringLiteral("metadata-only"), "algorithm", "std::rc::Rc::new(certificates)"])}
  }`;
}
