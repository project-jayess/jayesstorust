import { mutable } from "jayess:array";
import { callTypes, memberList } from "./module-members.js";
import { addTypedMember } from "./typed-member.js";

export function terminalMembers() {
  const members = memberList();
  const noArgs = callTypes().parameters;
  for (const name of ["ansi", "stripAnsi"]) { addTypedMember(members, "terminal", name, "string", mutable(["string"])); }
  for (const name of ["clearScreen", "clearLine"]) { addTypedMember(members, "terminal", name, "string", noArgs); }
  addTypedMember(members, "terminal", "cursorTo", "string", mutable(["number", "number"]));
  addTypedMember(members, "terminal", "size", "record?", noArgs);
  return members;
}

export function logMembers() {
  const members = memberList();
  for (const level of ["debug", "info", "warn", "error"]) {
    addTypedMember(members, "log", level, "null", mutable(["string"]));
  }
  addTypedMember(members, "log", "withLevel", "null", mutable(["string", "string"]));
  addTypedMember(members, "log", "formatJson", "string", mutable(["string", ""]));
  return members;
}

export function compressMembers() {
  const members = memberList();
  for (const name of ["deflate", "inflate", "gzip", "gunzip"]) {
    addTypedMember(members, "compress", name, "bytes", mutable(["bytes"]));
  }
  return members;
}
