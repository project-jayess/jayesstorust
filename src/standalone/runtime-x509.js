import { join } from "jayess:array";
import { x509Runtime } from "../rust/x509-runtime.js";
import { runtimeX509Records } from "./runtime-x509-records.js";
import { runtimeX509Verification } from "./runtime-x509-verification.js";

export function runtimeX509(parser, chrono, ring) {
  const verification = ring === "" ? "" : join(["\nuse ", ring, " as jayess_ring;\n", runtimeX509Verification], "");
  return join(["\nmod x509_runtime {\nuse super::*;\nuse ", parser, " as jayess_x509;\nuse ", chrono, " as jayess_chrono;\n",
    x509Runtime, runtimeX509Records, verification, "\n}\npub use self::x509_runtime::*;\n"], "");
}
