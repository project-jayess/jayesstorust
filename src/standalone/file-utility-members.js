import { join, length, mutable } from "jayess:array";
import { memberList } from "./module-members.js";
import { addTypedMember } from "./typed-member.js";

export function watchMembers() {
  const members = memberList();
  const handle = "watchHandle";
  addTypedMember(members, "watch", "watch", handle, mutable(["string", "record?"]), 1);
  addTypedMember(members, "watch", "poll", "sequence", mutable([handle]));
  addTypedMember(members, "watch", "close", "null", mutable([handle]));
  addTypedMember(members, "watch", "isWatcher", "boolean", mutable([""]));
  return members;
}

export function kvMembers() {
  const members = memberList();
  const handle = "kvHandle";
  const crates = mutable(["cap-std"]);
  addTypedMember(members, "kv", "open", handle, mutable(["string", "record?"]), 1, crates);
  addTypedMember(members, "kv", "isStore", "boolean", mutable([""]));
  const key = mutable([handle, "string"]);
  const operations = [
    { name: "get", result: "json?", parameters: key },
    { name: "has", result: "boolean", parameters: key },
    { name: "deleteKey", result: "boolean", parameters: key },
    { name: "keys", result: "sequence", parameters: mutable([handle]) },
    { name: "set", result: "null", parameters: mutable([handle, "string", ""]) },
  ];
  for (const entry of operations) {
    const arity = length(entry.parameters);
    addTypedMember(members, "kv", entry.name, "task", entry.parameters, arity, crates);
    addTypedMember(members, "kv", join([entry.name, "Sync"], ""), entry.result, entry.parameters, arity, crates);
  }
  return members;
}
