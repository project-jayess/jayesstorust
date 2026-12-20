import { mutable } from "jayess:array";
import { memberList } from "./module-members.js";
import { addTypedMember } from "./typed-member.js";

export function regexMembers() {
  const members = memberList();
  const pair = mutable(["regexHandle", "string"]);
  const replacement = mutable(["regexHandle", "string", "string"]);
  const crates = mutable(["regex"]);
  addTypedMember(members, "regex", "isRegex", "boolean", mutable([""]));
  addTypedMember(members, "regex", "create", "regexHandle", mutable(["string", "string"]), 1, crates);
  addTypedMember(members, "regex", "test", "boolean", pair, 2, crates);
  addTypedMember(members, "regex", "exec", "", pair, 2, crates);
  addTypedMember(members, "regex", "split", "sequence", pair, 2, crates);
  addTypedMember(members, "regex", "matchAll", "sequence", pair, 2, crates);
  addTypedMember(members, "regex", "replaceFirst", "string", replacement, 3, crates);
  addTypedMember(members, "regex", "replaceAll", "string", replacement, 3, crates);
  return members;
}
