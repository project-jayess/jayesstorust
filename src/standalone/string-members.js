import { join, length, mutable, push } from "jayess:array";
import { callTypes, memberList, moduleMember } from "./module-members.js";

function add(members, name, result, minimum, ...parameters) {
  const kinds = mutable(parameters);
  push(members, moduleMember(name, "function", join(["runtime::string_", name], ""), minimum,
    length(kinds), false, callTypes(kinds, result)));
}

export function stringMembers() {
  const members = memberList();
  for (const name of ["trim", "toLower", "toUpper"]) {
    add(members, name, "string", 1, "string");
  }
  for (const name of ["includes", "startsWith", "endsWith"]) {
    add(members, name, "boolean", 2, "string", "string");
  }
  for (const name of ["replaceFirst", "replaceAll"]) {
    add(members, name, "string", 3, "string", "string|regexHandle", "string");
  }
  for (const name of ["padStart", "padEnd"]) {
    add(members, name, "string", 2, "string", "number", "string");
  }
  add(members, "indexOf", "number", 2, "string", "string");
  add(members, "split", "sequence", 2, "string", "string");
  add(members, "slice", "string", 2, "string", "number", "number");
  add(members, "repeat", "string", 2, "string", "number");
  return members;
}
