import { mutable } from "jayess:array";
import { memberList } from "./module-members.js";
import { addTypedMember } from "./typed-member.js";

export function bufferMembers() {
  const members = memberList();
  addTypedMember(members, "buffer", "create", "bytes", mutable(["number"]));
  addTypedMember(members, "bytes", "length", "number", mutable(["bytes"]));
  for (const name of ["fromBytes", "toBytes"]) {
    addTypedMember(members, "buffer", name, "bytes", mutable(["bytes"]));
  }
  addTypedMember(members, "buffer", "read", "bytes", mutable(["bytes", "number", "number"]));
  addTypedMember(members, "buffer", "write", "bytes", mutable(["bytes", "number", "bytes"]));
  addTypedMember(members, "buffer", "concat", "bytes", mutable(["array|sequence"]));
  return members;
}
