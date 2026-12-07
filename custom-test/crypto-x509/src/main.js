import * as crypto from "jayess:crypto";
import { print } from "jayess:console";
import { readTextSync } from "jayess:fs";

function main() {
  const pem = readTextSync("custom-test/https-client/fixtures/server.pem");
  const certificate = crypto.certificateFromPem(pem);
  const metadata = crypto.certificateMetadata(certificate);
  if (metadata.subject !== "CN=127.0.0.1" || metadata.issuer !== "CN=Jayess probe CA" ||
      metadata.serialNumber !== "2a" || crypto.certificateSubject(certificate) !== metadata.subject) { return 1; }
  if (metadata.validityStart !== "2026-12-06T18:55:55.000Z" || metadata.validityEnd !== "2036-12-03T18:55:55.000Z") { return 2; }
  const first = crypto.certificateValidityAt(certificate, "2026-12-06T19:55:55+01:00");
  const last = crypto.certificateValidityAt(certificate, "2036-12-03T18:55:55Z");
  if (!first.valid || !last.valid || first.reason !== "valid") { return 3; }
  const early = crypto.certificateValidityAt(certificate, "2026-12-06T18:55:54.999Z");
  const late = crypto.certificateValidityAt(certificate, "2036-12-03T18:55:55.001Z");
  if (early.valid || early.reason !== "not-yet-valid" || late.valid || late.reason !== "expired") { return 4; }
  const opaque = crypto.certificateFromPem("-----BEGIN CERTIFICATE-----\nMAA=\n-----END CERTIFICATE-----");
  const unknown = crypto.certificateMetadata(opaque);
  if (unknown.subject !== null || unknown.validityStart !== null) { return 5; }
  try { crypto.certificateValidityAt(certificate, "bad date"); return 6; } catch (message) {}
  print(42);
  return 42;
}
