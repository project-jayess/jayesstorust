import * as crypto from "jayess:crypto";
import { set } from "jayess:bytes";
import { print } from "jayess:console";

function main() {
  const first = crypto.certificateFromPem("-----BEGIN CERTIFICATE-----\nMAA=\n-----END CERTIFICATE-----");
  const second = crypto.certificateFromPem("-----BEGIN CERTIFICATE-----\nAQ==\n-----END CERTIFICATE-----");
  const anchors = [first, second];
  if (crypto.validateTrustAnchors(anchors) !== anchors) { return 1; }
  const fingerprint = crypto.certificateFingerprint(second, "sha256");
  if (crypto.findTrustAnchorByFingerprint(anchors, fingerprint, "sha256") !== second) { return 2; }
  if (crypto.findTrustAnchorByFingerprint(anchors, "absent", "sha256") !== null ||
      crypto.findTrustAnchorByFingerprint([], fingerprint, "sha256") !== null) { return 3; }
  const bundle = crypto.trustAnchorsFromPem("-----BEGIN CERTIFICATE-----\nAQ==\n-----END CERTIFICATE-----");
  if (crypto.validateTrustAnchors(bundle) !== bundle ||
      crypto.findTrustAnchorByFingerprint(bundle, fingerprint, "sha256") === null) { return 4; }
  const firstFingerprint = crypto.certificateFingerprint(first, "sha256");
  const secondBytes = second.bytes;
  set(secondBytes, 0, 42);
  try { crypto.findTrustAnchorByFingerprint(anchors, firstFingerprint, "sha256"); return 5; } catch (message) {
    if (message !== "crypto.findTrustAnchorByFingerprint: invalid certificate container at index 1") { return 6; }
  }
  print(42);
  return 42;
}
