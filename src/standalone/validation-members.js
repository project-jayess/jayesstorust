import { mutable, pop } from "jayess:array";
import { memberList } from "./module-members.js";
import { addTypedMember } from "./typed-member.js";

export function validationMembers() {
  const members = memberList();
  const schema = "validationSchema";
  const any = mutable([""]);
  const empty = mutable([""]);
  pop(empty);
  addTypedMember(members, "validate", "isSchema", "boolean", any);
  for (const name of ["string", "number", "boolean", "array", "object"]) {
    addTypedMember(members, "validate", name, schema, empty);
  }
  for (const name of ["nullable", "optional", "arrayOf"]) {
    addTypedMember(members, "validate", name, schema, mutable([schema]));
  }
  for (const name of ["objectOf", "strictObjectOf", "config"]) {
    addTypedMember(members, "validate", name, schema, mutable(["record"]));
  }
  addTypedMember(members, "validate", "oneOf", schema, mutable(["array|sequence|json"]));
  addTypedMember(members, "validate", "validate", "record", mutable([schema, ""]));
  addTypedMember(members, "validate", "assertValid", "", mutable([schema, ""]));
  return members;
}
