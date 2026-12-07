import * as crypto from "jayess:crypto";
import { print } from "jayess:console";
import { readTextSync } from "jayess:fs";

function main() {
  const leaf = crypto.certificateFromPem(readTextSync("custom-test/https-client/fixtures/server.pem"));
  const ca = crypto.certificateFromPem(readTextSync("custom-test/https-client/fixtures/ca.pem"));
  const metadata = crypto.certificateVerificationMetadata(leaf, "sha256");
  if (metadata.kind !== "certificate" || metadata.source !== "pem" || metadata.label !== "CERTIFICATE" ||
      metadata.algorithm !== "sha256" || metadata.fingerprint !== crypto.certificateFingerprint(leaf, "sha256") ||
      metadata.subject !== "CN=127.0.0.1" || metadata.serialNumber !== "2a") { return 1; }
  const summary = crypto.certificateChainMetadata([leaf, ca], "sha512");
  if (summary.verified || summary.verification !== "metadata-only" || summary.algorithm !== "sha512") { return 2; }
  const entries = summary.certificates;
  var index = 0;
  for (const entry of entries) {
    if (index === 0 && entry.fingerprint !== crypto.certificateFingerprint(leaf, "sha512")) { return 3; }
    if (index === 1 && entry.fingerprint !== crypto.certificateFingerprint(ca, "sha512")) { return 4; }
    index = index + 1;
  }
  if (index !== 2) { return 5; }
  try { crypto.certificateChainMetadata([], "unknown"); return 6; } catch (message) {}
  print(42);
  return 42;
}
