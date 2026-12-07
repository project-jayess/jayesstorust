import { equals, fromUtf8 } from "jayess:bytes";
import { print } from "jayess:console";
import { createHash, digestHash, sha1, sha256, sha512, updateHash } from "jayess:crypto";

function start() {
  return createHash("sha256");
}

function main() {
  const handle = start();
  if (!equals(digestHash(handle), sha256(fromUtf8("")))) { return 1; }
  const alias = updateHash(handle, fromUtf8("ab"));
  if (alias !== handle || handle === start()) { return 2; }
  const snapshot = digestHash(alias);
  updateHash(alias, fromUtf8("c"));
  if (!equals(snapshot, sha256(fromUtf8("ab")))) { return 3; }
  if (!equals(digestHash(handle), sha256(fromUtf8("abc"))) || !equals(digestHash(handle), digestHash(alias))) { return 4; }
  const legacy = updateHash(createHash("sha1"), fromUtf8("abc"));
  const wide = updateHash(createHash("sha512"), fromUtf8("abc"));
  if (!equals(digestHash(legacy), sha1(fromUtf8("abc"))) || !equals(digestHash(wide), sha512(fromUtf8("abc")))) { return 5; }
  try { createHash("unknown"); return 6; } catch (message) {
    if (message !== "crypto.createHash: unsupported algorithm unknown") { return 7; }
  }
  print(42);
  return 42;
}
