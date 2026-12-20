import { mutable } from "jayess:array";
import { memberList } from "./module-members.js";
import { addTypedMember } from "./typed-member.js";

export function configTextMembers(module) {
  const members = memberList();
  addTypedMember(members, module, "parse", "dictionary", mutable(["string"]));
  addTypedMember(members, module, "stringify", "string", mutable(["record|dictionary"]));
  if (module === "ini") {
    const lookup = mutable(["dictionary", "string"]);
    addTypedMember(members, module, "getValue", "", lookup);
    addTypedMember(members, module, "getSection", "", lookup);
  }
  return members;
}
