import { certificateFields } from "../stdlib/x509.js";
import { emitThrow } from "./emit-exceptions.js";
import { emitAggregate } from "./emit-object.js";

export const x509Fields = [
  "certificate.as_ref().map(|cert| Rc::<str>::from(cert.subject().to_string()))",
  "certificate.as_ref().map(|cert| Rc::<str>::from(cert.issuer().to_string()))",
  "certificate.as_ref().map(|cert| Rc::<str>::from(cert.raw_serial_as_string()))",
  "window.and_then(|(start, _)| format_time(start))",
  "window.and_then(|(_, end)| format_time(end))",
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
    use jayess_chrono::{DateTime, SecondsFormat, Utc};
    let input = ${input};
    ${setup}
    let input = input.borrow();
    let der = input.4.borrow();
    if input.0.as_ref() != "certificate" || input.1.as_ref() != "pem" ||
        input.2.as_ref() != "CERTIFICATE" || der.is_empty() {
      ${emitThrow(`"crypto.${name}: invalid PEM certificate container"`)}
    }
    let certificate = jayess_x509::parse_x509_certificate(&der).ok()
      .and_then(|(remaining, cert)| remaining.is_empty().then_some(cert));
    let window = certificate.as_ref().map(|cert|
      (cert.validity().not_before.timestamp(), cert.validity().not_after.timestamp()));
    let format_time = |seconds| DateTime::<Utc>::from_timestamp(seconds, 0)
      .map(|time| Rc::<str>::from(time.to_rfc3339_opts(SecondsFormat::Millis, true)));
    ${body}
  }`;
}

function validityResult() {
  return `
    let checked = DateTime::parse_from_rfc3339(&timestamp).unwrap_or_else(|_| {
      ${emitThrow('"crypto.certificateValidityAt: expected an RFC 3339 timestamp"')}
    }).with_timezone(&Utc);
    let checked_at = Rc::<str>::from(checked.to_rfc3339_opts(SecondsFormat::AutoSi, true));
    let reason = match window {
      Some((start, end)) if start <= end => {
        let start = DateTime::<Utc>::from_timestamp(start, 0);
        let end = DateTime::<Utc>::from_timestamp(end, 0);
        match (start, end) {
          (Some(start), _) if checked < start => "not-yet-valid",
          (_, Some(end)) if checked > end => "expired",
          (Some(_), Some(_)) => "valid",
          _ => "unavailable",
        }
      }
      _ => "unavailable",
    };
    ${emitAggregate(["reason == \"valid\"", "Rc::<str>::from(reason)", "checked_at", ...x509Fields.slice(3)])}
  `;
}
