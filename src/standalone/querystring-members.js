import { mutable } from "jayess:array";
import { memberList } from "./module-members.js";
import { addTypedMember } from "./typed-member.js";

export function querystringMembers() {
  const members = memberList();
  addTypedMember(members, "querystring", "parse", "dictionary", mutable(["string"]));
  addTypedMember(members, "querystring", "get", "", mutable(["dictionary", "string"]));
  addTypedMember(members, "querystring", "has", "boolean", mutable(["dictionary", "string"]));
  addTypedMember(members, "querystring", "set", "dictionary", mutable(["dictionary", "string", "string"]));
  addTypedMember(members, "querystring", "stringify", "string", mutable(["record|dictionary"]));
  return members;
}
