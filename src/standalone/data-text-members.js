import { mutable } from "jayess:array";
import { memberList } from "./module-members.js";
import { addTypedMember } from "./typed-member.js";

export function csvMembers() {
  const members = memberList();
  addTypedMember(members, "csv", "parse", "sequence", mutable(["string"]));
  addTypedMember(members, "csv", "stringify", "string", mutable(["array|sequence"]));
  return members;
}

export function globMembers() {
  const members = memberList();
  const pair = mutable(["string", "string"]);
  addTypedMember(members, "glob", "matches", "boolean", pair);
  addTypedMember(members, "glob", "globSync", "sequence", pair);
  return members;
}
