import { mutable } from "jayess:array";
import { memberList } from "./module-members.js";
import { addTypedMember } from "./typed-member.js";
import { httpServerCrates } from "./http-server-members.js";

export function mimeMembers() {
  const members = memberList();
  const input = mutable(["string"]);
  for (const name of ["lookup", "extension", "charset"]) { addTypedMember(members, "mime", name, "string", input); }
  addTypedMember(members, "mime", "isText", "boolean", input);
  return members;
}

export function cookieMembers() {
  const members = memberList();
  addTypedMember(members, "cookie", "parse", "dictionary", mutable(["string?"]));
  addTypedMember(members, "cookie", "serialize", "string", mutable(["string", "string", "record"]));
  addTypedMember(members, "cookie", "get", "string?", mutable(["record", "string"]));
  addTypedMember(members, "cookie", "set", "null", mutable(["httpReply", "string", "string", "record"]), 4, httpServerCrates());
  return members;
}
