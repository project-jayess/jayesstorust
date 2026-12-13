import { mutable } from "jayess:array";
import { memberList } from "./module-members.js";
import { addTypedMember } from "./typed-member.js";

function add(members, name, result, ...parameters) {
  addTypedMember(members, "bytes", name, result, mutable(parameters));
}

export function bytesMembers() {
  const members = memberList();
  add(members, "fromUtf8", "bytes", "string");
  add(members, "fromArray", "bytes", "array|sequence");
  add(members, "toUtf8", "string", "bytes");
  add(members, "toArray", "sequence", "bytes");
  add(members, "length", "number", "bytes");
  add(members, "get", "number", "bytes", "number");
  add(members, "set", "bytes", "bytes", "number", "number");
  add(members, "fill", "bytes", "bytes", "number");
  addTypedMember(members, "bytes", "slice", "bytes", mutable(["bytes", "number", "number"]), 2);
  add(members, "concat", "bytes", "bytes", "bytes");
  add(members, "compare", "number", "bytes", "bytes");
  for (const name of ["equals", "startsWith", "endsWith"]) {
    add(members, name, "boolean", "bytes", "bytes");
  }
  add(members, "isBytes", "boolean", "");
  return members;
}
