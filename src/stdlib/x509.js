import { requireType } from "../semantic/check-expression.js";
import { nullable, recordType, sequenceType } from "../semantic/value-types.js";
import { chronoDependency } from "./date.js";
import { isCertificateArray, pemContainer } from "./pem.js";
import { ringDependency } from "./ring-dependency.js";
import { typedIntrinsic } from "./typed-intrinsic.js";

export const certificateFields = [
  ["Subject", "subject"], ["Issuer", "issuer"], ["SerialNumber", "serialNumber"],
  ["ValidityStart", "validityStart"], ["ValidityEnd", "validityEnd"],
];
const text = nullable("string");
const metadata = recordType(certificateFields.map(([, field]) => [field, text]));
export const verificationMetadata = recordType([
  ...["kind", "source", "label", "algorithm", "fingerprint"].map((field) => [field, "string"]),
  ...metadata.fields,
]);
const chainMetadata = recordType([
  ["verified", "boolean"], ["verification", "string"], ["algorithm", "string"],
  ["certificates", sequenceType(verificationMetadata)],
]);
const validity = recordType([
  ["valid", "boolean"], ["reason", "string"], ["checkedAt", "string"],
  ["validityStart", text], ["validityEnd", text],
]);
const x509 = { name: "x509-parser", alias: "jayess_x509", location: { version: "=0.18.1" } };
const metadataDependencies = [x509, chronoDependency];
const verificationDependencies = [...metadataDependencies, ringDependency];
const operation = (name, returnType, extra = [], dependencies = metadataDependencies) => [name, {
  intrinsic: `crypto.x509.${name}`, parameterTypes: [pemContainer, ...extra],
  returnType, dependencies,
}];

const chain = typedIntrinsic("crypto.x509.certificateChainMetadata", 2, ([certificates, algorithm], args, fail) => {
  if (!isCertificateArray(certificates)) fail(args[0], "Certificate chains require an array of certificate containers");
  requireType(algorithm, "string", args[1], "Digest algorithm", fail);
  return chainMetadata;
});

export const x509Builtins = [
  operation("certificateMetadata", metadata),
  ...certificateFields.map(([name]) => operation(`certificate${name}`, text)),
  operation("certificateValidityAt", validity, ["string"]),
  operation("certificateVerificationMetadata", verificationMetadata, ["string"], verificationDependencies),
  ["certificateChainMetadata", {
    ...chain,
    resolveIntrinsic(types, args, fail) {
      return { ...chain.resolveIntrinsic(types, args, fail), dependencies: verificationDependencies };
    },
  }],
];
