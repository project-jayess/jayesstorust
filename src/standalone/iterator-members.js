import { join, length, mutable, push } from "jayess:array";
import { callTypes, memberList, moduleMember } from "./module-members.js";
import { completionTarget, receiveTarget } from "./generator-expression.js";

export function iteratorMembers() {
  const members = memberList();
  const types = mutable(["iterator|asyncIterator", ""]);
  push(members, moduleMember("next", "function", "runtime::iterator_next", 1, 2, false,
    callTypes(types)));
  push(members, moduleMember("completion", "function", completionTarget, 1, 2, false,
    callTypes(types, "record")));
  push(members, moduleMember("receive", "function", receiveTarget, 2, 2));
  return members;
}

function iterMember(members, name, parameters, result) {
  const arity = length(parameters);
  push(members, moduleMember(name, "function", join(["runtime::iter_", name], ""), arity, arity, false,
    callTypes(parameters, result)));
}

export function iterMembers() {
  const members = memberList();
  iterMember(members, "range", mutable(["number", "number", "number"]), "iterator");
  iterMember(members, "chain", mutable(["iterator", "iterator"]), "iterator");
  iterMember(members, "next", mutable(["iterator"]), "");
  iterMember(members, "toArray", mutable(["iterator"]), "sequence");
  iterMember(members, "take", mutable(["iterator", "number"]), "sequence");
  iterMember(members, "reduce", mutable(["iterator", "function", ""]), "");
  for (const name of ["map", "filter"]) { iterMember(members, name, mutable(["iterator", "function"]), "sequence"); }
  for (const name of ["some", "every"]) { iterMember(members, name, mutable(["iterator", "function"]), "boolean"); }
  iterMember(members, "forEach", mutable(["iterator", "function"]), "null");
  iterMember(members, "find", mutable(["iterator", "function"]), "");
  return members;
}
