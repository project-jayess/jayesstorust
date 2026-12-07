import { emitBytesValue } from "./emit-byte-ranges.js";
import { emitDigest } from "./emit-digests.js";
import { emitThrow } from "./emit-exceptions.js";
import { emitHashHandle } from "./emit-hash-handle.js";
import { emitPem } from "./emit-pem.js";
import { emitX509 } from "./emit-x509.js";
import { emitX509Verification } from "./emit-x509-verification.js";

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
      use jayess_ring::hmac;
      let key = ${key};
      let bytes = ${bytes};
      let signing_key = hmac::Key::new(hmac::${algorithm}, &key.borrow());
      let tag = hmac::sign(&signing_key, &bytes.borrow());
      ${emitBytesValue("tag.as_ref().to_vec()")}
    }`;
  }
  if (operation === "crypto.hkdfSha256") return emitHkdf(args);
  if (operation === "crypto.randomBytes") return emitRandomBytes(args[0]);
  return emitHashHandle(operation, args) ?? emitDigest(operation, args, types);
}

function emitHkdf([key, salt, info, count]) {
  const failed = emitThrow('"crypto.hkdfSha256: key derivation failed"');
  return `{
    use jayess_ring::hkdf;
    struct OutputSize(usize);
    impl hkdf::KeyType for OutputSize { fn len(&self) -> usize { self.0 } }
    let key = ${key};
    let salt = ${salt};
    let info = ${info};
    let size: f64 = ${count};
    if !(0.0..=8160.0).contains(&size) || size.fract() != 0.0 {
      ${emitThrow('"crypto.hkdfSha256: expected a whole output length from 0 to 8160"')}
    }
    let salt = salt.borrow();
    let salt = hkdf::Salt::new(hkdf::HKDF_SHA256, if salt.is_empty() { &[0; 32] } else { &salt });
    let prk = salt.extract(&key.borrow());
    let info = info.borrow();
    let info = [info.as_slice()];
    let mut output = vec![0; size as usize];
    let okm = prk.expand(&info, OutputSize(output.len())).unwrap_or_else(|_| { ${failed} });
    okm.fill(&mut output).unwrap_or_else(|_| { ${failed} });
    ${emitBytesValue("output")}
  }`;
}

function emitRandomBytes(count) {
  return `{
    use jayess_ring::rand::{SecureRandom, SystemRandom};
    let count: f64 = ${count};
    if !(count >= 0.0 && count < isize::MAX as f64 && count.fract() == 0.0) {
      ${emitThrow('"crypto.randomBytes: expected a non-negative whole byte count in range"')}
    }
    let mut output = Vec::new();
    output.try_reserve_exact(count as usize).unwrap_or_else(|_| {
      ${emitThrow('"crypto.randomBytes: could not allocate the requested buffer"')}
    });
    output.resize(count as usize, 0);
    SystemRandom::new().fill(&mut output).unwrap_or_else(|_| {
      ${emitThrow('"crypto.randomBytes: system randomness unavailable"')}
    });
    ${emitBytesValue("output")}
  }`;
}
