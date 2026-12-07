import * as crypto from "jayess:crypto";
import { length } from "jayess:bytes";
import { hexEncode } from "jayess:encoding";
import { print } from "jayess:console";

function main() {
  const input = "  -----BEGIN CERTIFICATE-----\r\n  MAA=\r\n-----END CERTIFICATE-----";
  const certificate = crypto.certificateFromPem(input);
  if (certificate.kind !== "certificate" || certificate.label !== "CERTIFICATE" || certificate.source !== "pem") { return 1; }
  if (certificate.pem !== "-----BEGIN CERTIFICATE-----\nMAA=\n-----END CERTIFICATE-----\n") { return 2; }
  if (hexEncode(certificate.bytes) !== "3000" ||
      crypto.certificateFingerprint(certificate, "sha256") !== hexEncode(crypto.sha256(certificate.bytes))) { return 3; }
  const anchors = crypto.trustAnchorsFromPem("-----BEGIN CERTIFICATE-----\nMAA=\n-----END CERTIFICATE-----\n\n-----BEGIN CERTIFICATE-----\nAQ==\n-----END CERTIFICATE-----");
  var total = 0;
  for (const anchor of anchors) { total = total + length(anchor.bytes); }
  if (total !== 3) { return 4; }
  const key = crypto.privateKeyFromPem("-----BEGIN EC PRIVATE KEY-----\nMAA=\n-----END EC PRIVATE KEY-----");
  const metadata = crypto.privateKeyMetadata(key);
  if (metadata.kind !== "ec" || metadata.encodedLength !== 2 ||
      crypto.privateKeyKind(key) !== "ec" || crypto.privateKeyEncodedLength(key) !== 2) { return 5; }
  try { crypto.certificateFingerprint(key, "sha256"); return 6; } catch (message) {}
  try { crypto.certificateFromPem("-----BEGIN CERTIFICATE-----\nMAA=\n-----END PRIVATE KEY-----"); return 7; } catch (message) {}
  try { crypto.trustAnchorsFromPem(""); return 8; } catch (message) {}
  print(42);
  return 42;
}
