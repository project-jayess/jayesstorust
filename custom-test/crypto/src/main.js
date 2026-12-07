import * as crypto from "jayess:crypto";
import { equals, fromUtf8, length } from "jayess:bytes";
import { hexDecode, hexEncode } from "jayess:encoding";
import { print } from "jayess:console";

function main() {
  const key = fromUtf8("key");
  const data = fromUtf8("The quick brown fox jumps over the lazy dog");
  if (hexEncode(crypto.hmacSha1(key, data)) !== "de7c9b85b8b78aa6bc8a7a36f70a90701c9db4d9") { return 1; }
  if (hexEncode(crypto.hmacSha256(key, data)) !== "f7bc83f430538424b13298e6aa6fb143ef4d59a14946175997479dbc2d1a3cd8") { return 2; }
  if (length(crypto.hmacSha512(key, data)) !== 64) { return 3; }
  const ikm = hexDecode("0b0b0b0b0b0b0b0b0b0b0b0b0b0b0b0b0b0b0b0b0b0b");
  const salt = hexDecode("000102030405060708090a0b0c");
  const info = hexDecode("f0f1f2f3f4f5f6f7f8f9");
  const result = crypto.hkdfSha256(ikm, salt, info, 42);
  if (hexEncode(result) !== "3cb25f25faacd57a90434f64d0362f2a2d2d0a90cf1a5a4c5db02d56ecc4c5bf34007208d5b887185865") { return 4; }
  const empty = fromUtf8("");
  if (length(crypto.hkdfSha256(ikm, empty, empty, 0)) !== 0) { return 5; }
  try { crypto.hkdfSha256(key, salt, info, 8161); return 6; } catch (message) {}
  const random = crypto.randomBytes(32);
  if (length(random) !== 32 || equals(random, crypto.randomBytes(32)) || length(crypto.randomBytes(0)) !== 0) { return 7; }
  try { crypto.randomBytes(0.5); return 8; } catch (message) {}
  print(42);
  return 42;
}
