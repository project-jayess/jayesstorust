import { join, push } from "jayess:array";
import { callTypes, memberList, moduleMember } from "./module-members.js";

function numericMember(module, name, minimum, maximum, parameter, result) {
  return moduleMember(name, "function", join(["runtime::", module, "_", name], ""), minimum, maximum, false,
    callTypes(null, result, parameter));
}

export function mathMembers() {
  const members = memberList();
  for (const name of ["abs", "floor", "ceil", "round", "sin", "cos"]) {
    push(members, numericMember("math", name, 1, 1, "number", "number"));
  }
  for (const name of ["min", "max"]) {
    push(members, numericMember("math", name, 1, -1, "number", "number"));
  }
  for (const name of ["pow", "atan2"]) {
    push(members, numericMember("math", name, 2, 2, "number", "number"));
  }
  push(members, numericMember("math", "sqrt", 1, 1, "number", ""));
  return members;
}

export function numberMembers() {
  const members = memberList();
  for (const name of ["isFinite", "isInteger"]) {
    push(members, numericMember("number", name, 1, 1, "", "boolean"));
  }
  for (const name of ["parseFloat", "parseInt"]) {
    push(members, numericMember("number", name, 1, 1, "string", ""));
  }
  return members;
}
