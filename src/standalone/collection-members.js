import { mutable, push } from "jayess:array";
import { callTypes, memberList, moduleMember } from "./module-members.js";
import { addTypedMember } from "./typed-member.js";

export function mapMembers() {
  const members = memberList();
  const handle = "mapHandle";
  const target = mutable([handle]);
  const key = mutable([handle, ""]);
  addTypedMember(members, "map", "create", handle, callTypes().parameters);
  addTypedMember(members, "map", "isMap", "boolean", mutable([""]));
  addTypedMember(members, "map", "has", "boolean", key);
  addTypedMember(members, "map", "deleteKey", "boolean", key);
  addTypedMember(members, "map", "get", "", key);
  addTypedMember(members, "map", "set", handle, mutable([handle, "", ""]));
  addTypedMember(members, "map", "clear", handle, target);
  addTypedMember(members, "map", "size", "number", target);
  for (const name of ["keys", "values", "entries"]) { addTypedMember(members, "map", name, "sequence", target); }
  addTypedMember(members, "map", "fromEntries", handle, mutable(["array|sequence"]));
  for (const name of ["setAll", "deleteAll"]) {
    addTypedMember(members, "map", name, handle, mutable([handle, "array|sequence"]));
  }
  return members;
}

export function setMembers() {
  const members = memberList();
  const handle = "setHandle";
  const target = mutable([handle]);
  const member = mutable([handle, ""]);
  addTypedMember(members, "set", "create", handle, callTypes().parameters);
  addTypedMember(members, "set", "isSet", "boolean", mutable([""]));
  addTypedMember(members, "set", "fromValues", handle, mutable(["array|sequence"]));
  addTypedMember(members, "set", "add", handle, member);
  addTypedMember(members, "set", "has", "boolean", member);
  addTypedMember(members, "set", "deleteValue", "boolean", member);
  addTypedMember(members, "set", "clear", handle, target);
  addTypedMember(members, "set", "size", "number", target);
  for (const name of ["values", "entries"]) { addTypedMember(members, "set", name, "sequence", target); }
  for (const name of ["union", "intersection", "difference"]) {
    addTypedMember(members, "set", name, handle, mutable([handle, handle]));
  }
  return members;
}

export function eventMembers() {
  const members = memberList();
  const handle = "eventEmitter";
  const listener = mutable([handle, "string", "function"]);
  push(members, moduleMember("create", "function", "runtime::events_create", 0, -1, false,
    callTypes(callTypes().parameters, handle)));
  for (const name of ["on", "once"]) { addTypedMember(members, "events", name, handle, listener); }
  addTypedMember(members, "events", "off", "number", listener);
  addTypedMember(members, "events", "listenerCount", "number", mutable([handle, "string"]));
  push(members, moduleMember("emit", "function", "runtime::events_emit", 2, -1, false,
    callTypes(mutable([handle, "string"]), "number")));
  return members;
}
