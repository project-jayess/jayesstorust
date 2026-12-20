export function runtimeHashPredicate() {
  return `pub fn crypto_isHash(args: Vec<V>) -> V { V::Bool(value_kind(&args[0]) == "hashHandle") }`;
}

export const runtimeCrypto = `
use jayess_ring::{digest, hmac};

fn digest_context(value: &V) -> Rc<RefCell<digest::Context>> { native_payload(value, "hashHandle") }
fn crypto_digest(algorithm: &'static digest::Algorithm, input: &V) -> V {
    V::bytes(digest::digest(algorithm, &borrow_bytes(input)).as_ref().to_vec())
}

pub fn crypto_sha1(args: Vec<V>) -> V { crypto_digest(&digest::SHA1_FOR_LEGACY_USE_ONLY, &args[0]) }
pub fn crypto_sha256(args: Vec<V>) -> V { crypto_digest(&digest::SHA256, &args[0]) }
pub fn crypto_sha512(args: Vec<V>) -> V { crypto_digest(&digest::SHA512, &args[0]) }

pub fn crypto_createHash(args: Vec<V>) -> V {
    let name = text(&args[0]);
    let algorithm = ring_digest_algorithm(name)
        .unwrap_or_else(|| fault(&format!("crypto.createHash: unsupported algorithm {name}")));
    V::native_value("hashHandle", RefCell::new(digest::Context::new(algorithm)))
}

pub fn crypto_updateHash(args: Vec<V>) -> V {
    digest_context(&args[0]).borrow_mut().update(&borrow_bytes(&args[1]));
    args[0].clone()
}

pub fn crypto_digestHash(args: Vec<V>) -> V {
    V::bytes(digest_context(&args[0]).borrow().clone().finish().as_ref().to_vec())
}

fn signed_hmac(algorithm: hmac::Algorithm, args: &[V]) -> V {
    V::bytes(ring_hmac(algorithm, &borrow_bytes(&args[0]), &borrow_bytes(&args[1])))
}

pub fn crypto_hmacSha1(args: Vec<V>) -> V { signed_hmac(hmac::HMAC_SHA1_FOR_LEGACY_USE_ONLY, &args) }
pub fn crypto_hmacSha256(args: Vec<V>) -> V { signed_hmac(hmac::HMAC_SHA256, &args) }
pub fn crypto_hmacSha512(args: Vec<V>) -> V { signed_hmac(hmac::HMAC_SHA512, &args) }

pub fn crypto_hkdfSha256(args: Vec<V>) -> V {
    let result = ring_hkdf(&borrow_bytes(&args[0]), &borrow_bytes(&args[1]), &borrow_bytes(&args[2]), number(&args[3]));
    V::bytes(result.unwrap_or_else(|error| fault(&format!("crypto.hkdfSha256: {error}"))))
}

pub fn crypto_randomBytes(args: Vec<V>) -> V {
    V::bytes(ring_random(number(&args[0])).unwrap_or_else(|error| fault(&format!("crypto.randomBytes: {error}"))))
}
`;
