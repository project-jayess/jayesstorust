import { mutable } from "jayess:array";
import { memberList } from "./module-members.js";
import { addTypedMember } from "./typed-member.js";

export function htmlMembers() {
  const members = memberList();
  for (const name of ["escapeText", "escapeAttribute", "sanitizeSubset"]) {
    addTypedMember(members, "html", name, "string", mutable(["string"]));
  }
  addTypedMember(members, "html", "tag", "string", mutable(["string", "record|dictionary", "array|sequence"]));
  addTypedMember(members, "html", "fragment", "string", mutable(["array|sequence"]));
  return members;
}

export function markdownMembers() {
  const members = memberList();
  for (const name of ["toHtml", "toSafeHtml"]) {
    addTypedMember(members, "markdown", name, "string", mutable(["string"]));
  }
  addTypedMember(members, "markdown", "tokenize", "sequence", mutable(["string"]));
  return members;
}
