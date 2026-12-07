import { requireType } from "../semantic/check-expression.js";
import { nullable, recordType, sameType, sequenceType } from "../semantic/value-types.js";
import { ringDependency } from "./ring-dependency.js";
import { typedIntrinsic } from "./typed-intrinsic.js";

export const pemContainer = recordType([
  ["kind", "string"], ["source", "string"], ["label", "string"], ["pem", "string"], ["bytes", "bytes"],
]);
const container = pemContainer;
export function isCertificateArray(type) {
  return type?.kind === "array" ? type.fields.every(([, item]) => sameType(item, pemContainer))
    : ["sequence", "vector"].includes(type?.kind) && sameType(type.element, pemContainer);
}
const metadata = recordType([["kind", "string"], ["encodedLength", "number"]]);
const operation = (name, parameterTypes, returnType, dependency) =>
  [name, { intrinsic: `crypto.pem.${name}`, parameterTypes, returnType, dependency }];

function trustAnchors(name, lookup) {
  const target = typedIntrinsic(`crypto.pem.${name}`, lookup ? 3 : 1, ([anchors, fingerprint, algorithm], args, fail) => {
    if (!isCertificateArray(anchors)) fail(args[0], `crypto.${name} requires an array of certificate containers`);
    if (!lookup) return anchors;
    requireType(fingerprint, "string", args[1], "Certificate fingerprint", fail);
    requireType(algorithm, "string", args[2], "Digest algorithm", fail);
    return nullable(container);
  });
  return [name, lookup ? {
    ...target,
    resolveIntrinsic(types, args, fail) {
      return { ...target.resolveIntrinsic(types, args, fail), dependency: ringDependency };
    },
  } : target];
}

export const pemBuiltins = [
  operation("certificateFromPem", ["string"], container),
  operation("privateKeyFromPem", ["string"], container),
  operation("trustAnchorsFromPem", ["string"], sequenceType(container)),
  operation("certificateFingerprint", [container, "string"], "string", ringDependency),
  operation("privateKeyMetadata", [container], metadata),
  operation("privateKeyKind", [container], "string"),
  operation("privateKeyEncodedLength", [container], "number"),
  trustAnchors("validateTrustAnchors", false),
  trustAnchors("findTrustAnchorByFingerprint", true),
];
