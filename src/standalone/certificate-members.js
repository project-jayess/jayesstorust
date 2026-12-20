import { join, mutable } from "jayess:array";
import { addTypedMember } from "./typed-member.js";

export function addPemMembers(members) {
  for (const name of ["certificateFromPem", "privateKeyFromPem"]) {
    addTypedMember(members, "crypto", name, "record", mutable(["string"]));
  }
  addTypedMember(members, "crypto", "trustAnchorsFromPem", "sequence", mutable(["string"]));
  addTypedMember(members, "crypto", "privateKeyMetadata", "record", mutable(["record"]));
  addTypedMember(members, "crypto", "privateKeyKind", "string", mutable(["record"]));
  addTypedMember(members, "crypto", "privateKeyEncodedLength", "number", mutable(["record"]));
  addTypedMember(members, "crypto", "validateTrustAnchors", "", mutable(["array|sequence"]));
  const ring = mutable(["ring"]);
  addTypedMember(members, "crypto", "certificateFingerprint", "string", mutable(["record", "string"]), 2, ring);
  addTypedMember(members, "crypto", "findTrustAnchorByFingerprint", "record?",
    mutable(["array|sequence", "string", "string"]), 3, ring);
}

export function addX509Members(members) {
  const reader = mutable(["x509-parser", "chrono"]);
  const certificate = mutable(["record"]);
  for (const field of ["Subject", "Issuer", "SerialNumber", "ValidityStart", "ValidityEnd"]) {
    addTypedMember(members, "crypto", join(["certificate", field], ""), "string?", certificate, 1, reader);
  }
  addTypedMember(members, "crypto", "certificateMetadata", "record", certificate, 1, reader);
  addTypedMember(members, "crypto", "certificateValidityAt", "record", mutable(["record", "string"]), 2, reader);
  const digests = mutable(["x509-parser", "chrono", "ring"]);
  addTypedMember(members, "crypto", "certificateVerificationMetadata", "record", mutable(["record", "string"]), 2, digests);
  addTypedMember(members, "crypto", "certificateChainMetadata", "record", mutable(["array|sequence", "string"]), 2, digests);
}
