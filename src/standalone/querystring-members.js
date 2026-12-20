import { mutable, push } from "jayess:array";
import { aliasMember, findMember, memberList } from "./module-members.js";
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

export function formMembers() {
  const source = querystringMembers();
  const members = memberList();
  for (const pair of [
    { publicName: "parseUrlEncoded", name: "parse" },
    { publicName: "stringifyUrlEncoded", name: "stringify" },
    { publicName: "field", name: "get" },
    { publicName: "setField", name: "set" },
  ]) {
    push(members, aliasMember(findMember(source, pair.name), pair.publicName));
  }
  return members;
}
