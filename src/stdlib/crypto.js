import { cryptoDigestBuiltins } from "./digests.js";
import { ringDependency } from "./ring-dependency.js";
import { pemBuiltins } from "./pem.js";
import { x509Builtins } from "./x509.js";

const operation = (name, parameterTypes, returnType = "bytes") => [name, {
  intrinsic: `crypto.${name}`, parameterTypes, returnType, dependency: ringDependency,
}];

export const cryptoBuiltins = new Map([
  ...cryptoDigestBuiltins,
  ...pemBuiltins,
  ...x509Builtins,
  ...["hmacSha1", "hmacSha256", "hmacSha512"].map((name) => operation(name, ["bytes", "bytes"])),
  operation("hkdfSha256", ["bytes", "bytes", "bytes", "number"]),
  operation("randomBytes", ["number"]),
  operation("createHash", ["string"], "hashHandle"),
  operation("updateHash", ["hashHandle", "bytes"], "hashHandle"),
  operation("digestHash", ["hashHandle"]),
  ["isHash", { intrinsic: "crypto.isHash", parameterTypes: ["any"], returnType: "boolean" }],
]);
