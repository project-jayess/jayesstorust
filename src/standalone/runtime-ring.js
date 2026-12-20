import { join } from "jayess:array";
import { ringCryptoRuntime } from "../rust/ring-crypto-runtime.js";
import { ringDigestRuntime } from "../rust/ring-digest-runtime.js";
import { runtimeCrypto } from "./runtime-crypto.js";
import { runtimeFileHash } from "./runtime-file-hash.js";
import { runtimePemFingerprints } from "./runtime-pem-fingerprints.js";

export function runtimeRing(alias, hasCrypto, hasHash) {
  return join(["\nmod ring_runtime {\nuse super::*;\nuse ", alias, " as jayess_ring;\n",
    ringCryptoRuntime, ringDigestRuntime, runtimeCrypto, hasHash ? runtimeFileHash() : "",
    hasCrypto ? runtimePemFingerprints() : "", "\n}\npub use self::ring_runtime::*;\n"], "");
}
