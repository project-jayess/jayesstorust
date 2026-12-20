import { mutable } from "jayess:array";
import { memberList } from "./module-members.js";
import { addTypedMember } from "./typed-member.js";

export function colorMembers() {
  const members = memberList();
  addTypedMember(members, "color", "rgb", "record", mutable(["number", "number", "number"]));
  addTypedMember(members, "color", "rgba", "record", mutable(["number", "number", "number", "number"]));
  addTypedMember(members, "color", "parse", "record", mutable(["string"]));
  addTypedMember(members, "color", "toHex", "string", mutable(["record"]));
  addTypedMember(members, "color", "mix", "record", mutable(["record", "record", "number"]));
  for (const name of ["withAlpha", "lighten", "darken"]) { addTypedMember(members, "color", name, "record", mutable(["record", "number"])); }
  return members;
}

export function layoutMembers() {
  const members = memberList();
  addTypedMember(members, "layout", "rect", "record", mutable(["number", "number", "number", "number"]));
  addTypedMember(members, "layout", "contains", "boolean", mutable(["record", "number", "number"]));
  addTypedMember(members, "layout", "intersect", "record?", mutable(["record", "record"]));
  addTypedMember(members, "layout", "inset", "record", mutable(["record", "number"]));
  for (const name of ["row", "column"]) { addTypedMember(members, "layout", name, "sequence", mutable(["record", "number"])); }
  addTypedMember(members, "layout", "grid", "sequence", mutable(["record", "number", "number"]));
  return members;
}
