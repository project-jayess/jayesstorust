import { mutable, push } from "jayess:array";
import { aliasMember, callTypes, findMember, memberList } from "./module-members.js";
import { addTypedMember } from "./typed-member.js";

export function processMembers() {
  const members = memberList();
  const empty = callTypes().parameters;
  for (const name of ["argv", "envKeys", "envEntries"]) { addTypedMember(members, "process", name, "sequence", empty); }
  addTypedMember(members, "process", "cwd", "string", empty);
  addTypedMember(members, "process", "getEnv", "", mutable(["string"]));
  addTypedMember(members, "process", "hasEnv", "boolean", mutable(["string"]));
  addTypedMember(members, "process", "exit", "null", mutable(["number"]));
  return members;
}

export function osMembers() {
  const members = memberList();
  const empty = callTypes().parameters;
  for (const name of ["platform", "arch", "newline", "tmpDir"]) { addTypedMember(members, "os", name, "string", empty); }
  for (const name of ["homeDir", "hostname"]) { addTypedMember(members, "os", name, "", empty); }
  return members;
}

export function systemMembers() {
  const process = processMembers();
  const members = memberList();
  push(members, aliasMember(findMember(process, "argv"), "args"));
  for (const name of ["cwd", "getEnv", "hasEnv"]) { push(members, findMember(process, name)); }
  addTypedMember(members, "system", "exitCode", "number", mutable(["number"]));
  return members;
}
