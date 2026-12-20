import { mutable } from "jayess:array";
import { callTypes, memberList } from "./module-members.js";
import { addTypedMember } from "./typed-member.js";

export function cliMembers() {
  const members = memberList();
  addTypedMember(members, "cli", "parse", "record", mutable(["array|sequence"]));
  addTypedMember(members, "cli", "parseArgv", "record", callTypes().parameters);
  addTypedMember(members, "cli", "flag", "boolean", mutable(["record", "string"]));
  addTypedMember(members, "cli", "option", "string", mutable(["record", "string", "string"]));
  addTypedMember(members, "cli", "positional", "string", mutable(["record", "number", "string"]));
  return members;
}
