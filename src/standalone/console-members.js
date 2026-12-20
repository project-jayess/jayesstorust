import { mutable, push } from "jayess:array";
import { aliasMember, callTypes, findMember, memberList } from "./module-members.js";
import { addTypedMember } from "./typed-member.js";

export function consoleMembers() {
  const members = memberList();
  const scalar = mutable(["null|string|number|boolean|markup"]);
  const string = mutable(["string"]);
  addTypedMember(members, "console", "print", "null", scalar);
  addTypedMember(members, "console", "error", "null", scalar);
  push(members, aliasMember(findMember(members, "print"), "log"));
  addTypedMember(members, "console", "write", "null", string);
  addTypedMember(members, "console", "writeLine", "null", string);
  addTypedMember(members, "console", "readStdin", "string", callTypes().parameters);
  addTypedMember(members, "console", "readLine", "string?", callTypes().parameters);
  addTypedMember(members, "console", "prompt", "string?", string);
  return members;
}
