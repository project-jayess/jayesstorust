import { emitBytesValue } from "./emit-byte-ranges.js";
import { emitDigest } from "./emit-digests.js";
import { emitThrow } from "./emit-exceptions.js";
import { emitHashHandle } from "./emit-hash-handle.js";
import { emitPem } from "./emit-pem.js";
import { emitX509 } from "./emit-x509.js";
import { emitX509Verification } from "./emit-x509-verification.js";
import { ringCryptoRuntime } from "./ring-crypto-runtime.js";

const hmacAlgorithms = {
  "crypto.hmacSha1": "HMAC_SHA1_FOR_LEGACY_USE_ONLY",
  "crypto.hmacSha256": "HMAC_SHA256",
  "crypto.hmacSha512": "HMAC_SHA512",
};

export function emitCrypto(operation, args, types) {
  if (operation.startsWith("crypto.pem.")) return emitPem(operation, args, types);
  if (operation.startsWith("crypto.x509.")) {
    const name = operation.slice("crypto.x509.".length);
    if (["certificateVerificationMetadata", "certificateChainMetadata"].includes(name)) {
      return emitX509Verification(name, args, types);
    }
    return emitX509(operation, args);
  }
  const algorithm = hmacAlgorithms[operation];
  if (algorithm) {
    const [key, bytes] = args;
    return `{
      ${ringCryptoRuntime}
      let key = ${key};
      let bytes = ${bytes};
      let output = ring_hmac(jayess_ring::hmac::${algorithm}, &key.borrow(), &bytes.borrow());
      ${emitBytesValue("output")}
    }`;
  }
  if (operation === "crypto.hkdfSha256") return emitHkdf(args);
  if (operation === "crypto.randomBytes") return emitRandomBytes(args[0]);
  return emitHashHandle(operation, args) ?? emitDigest(operation, args, types);
}

function emitHkdf([key, salt, info, count]) {
  return `{
    ${ringCryptoRuntime}
    let key = ${key};
    let salt = ${salt};
    let info = ${info};
    let size: f64 = ${count};
    let output = ring_hkdf(&key.borrow(), &salt.borrow(), &info.borrow(), size).unwrap_or_else(|error| {
      ${emitThrow('format!("crypto.hkdfSha256: {}", error)')}
    });
    ${emitBytesValue("output")}
  }`;
}

function emitRandomBytes(count) {
  return `{
    ${ringCryptoRuntime}
    let output = ring_random(${count}).unwrap_or_else(|error| {
      ${emitThrow('format!("crypto.randomBytes: {}", error)')}
    });
    ${emitBytesValue("output")}
  }`;
}
