import { certificateFields } from "../stdlib/x509.js";
import { emitThrow } from "./emit-exceptions.js";
import { emitAggregate } from "./emit-object.js";
import { pemChecks } from "./pem-runtime.js";
import { x509Runtime } from "./x509-runtime.js";

export const x509Fields = [
  "metadata.subject.as_deref().map(Rc::<str>::from)",
  "metadata.issuer.as_deref().map(Rc::<str>::from)",
  "metadata.serial_number.as_deref().map(Rc::<str>::from)",
  "metadata.validity_start().map(Rc::<str>::from)",
  "metadata.validity_end().map(Rc::<str>::from)",
];

export function emitX509(operation, [input, timestamp]) {
  const name = operation.slice("crypto.x509.".length);
  const index = certificateFields.findIndex(([suffix]) => name === `certificate${suffix}`);
  const body = name === "certificateValidityAt" ? validityResult()
    : name === "certificateMetadata" ? emitAggregate(x509Fields) : x509Fields[index];
  return emitX509Record(name, input, body, timestamp === undefined ? "" : `let timestamp = ${timestamp};`);
}

export function emitX509Record(name, input, body, setup = "") {
  return `{
    use std::rc::Rc;
    ${pemChecks} ${x509Runtime}
    let input = ${input};
    ${setup}
    let input = input.borrow();
    let der = input.4.borrow();
    if !pem_certificate(&input.0, &input.1, &input.2, &der) {
      ${emitThrow(`"crypto.${name}: invalid PEM certificate container"`)}
    }
    let metadata = x509_info(&der);
    ${body}
  }`;
}

function validityResult() {
  return `
    let (reason, checked_at) = x509_validity(&metadata, &timestamp).unwrap_or_else(|message| {
      ${emitThrow('format!("crypto.certificateValidityAt: {}", message)')}
    });
    ${emitAggregate(["reason == \"valid\"", "Rc::<str>::from(reason)", "Rc::<str>::from(checked_at)", ...x509Fields.slice(3)])}
  `;
}
