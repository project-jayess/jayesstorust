import { mutable, pop, push, join } from "jayess:array";
import { edgeError } from "./module-graph.js";

function emptyKinds() {
  const kinds = mutable([""]);
  pop(kinds);
  return kinds;
}

export function callTypes(parameters = emptyKinds(), result = "", rest = "", subject = "Call argument") {
  return { parameters, result, rest, subject };
}

export function moduleMember(name = "", kind = "", target = "", minimum = 0, maximum = -1, writable = false,
  types = callTypes(), runtimeCrates = emptyKinds()) {
  return { name, kind, target, minimum, maximum, writable, types, runtimeCrates };
}

export function memberList() {
  const members = mutable([moduleMember()]);
  pop(members);
  return members;
}

export function findMember(members, name) {
  for (const member of members) {
    if (member.name === name) { return member; }
  }
  return moduleMember();
}

export function aliasMember(member, name) {
  return moduleMember(name, member.kind, member.target, member.minimum, member.maximum, false, member.types, member.runtimeCrates);
}

export function addMember(members, member, module, offset, context) {
  if (findMember(members, member.name).kind !== "") {
    edgeError(module, offset, join(["Duplicate ", context, " '", member.name, "'"], ""));
  }
  push(members, member);
}
