import { mutable } from "jayess:array";
import { memberList } from "./module-members.js";
import { addTypedMember } from "./typed-member.js";

export function yamlMembers() {
  const members = memberList();
  addTypedMember(members, "yaml", "parse", "json", mutable(["string"]));
  addTypedMember(members, "yaml", "stringify", "string", mutable(["dictionary|json|record"]));
  return members;
}

export function xmlMembers() {
  const members = memberList();
  addTypedMember(members, "xml", "parse", "json", mutable(["string|markup"]), 1, mutable(["roxmltree"]));
  addTypedMember(members, "xml", "stringify", "string", mutable(["dictionary|json|record"]));
  addTypedMember(members, "xml", "isMarkup", "boolean", mutable([""]));
  return members;
}
