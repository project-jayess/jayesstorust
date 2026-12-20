import { join, mutable } from "jayess:array";
import { memberList } from "./module-members.js";
import { addTypedMember } from "./typed-member.js";

export function subprocessMembers() {
  const members = memberList();
  const command = mutable(["string", "array|sequence", "record"]);
  for (const entry of [
    { name: "run", result: "record" }, { name: "runText", result: "string" },
    { name: "runBytes", result: "bytes" }, { name: "runJson", result: "json" },
  ]) {
    addTypedMember(members, "subprocess", entry.name, "task", command, 2);
    addTypedMember(members, "subprocess", join([entry.name, "Sync"], ""), entry.result, command, 2);
  }
  addTypedMember(members, "subprocess", "spawn", "processHandle", command, 2);
  const handle = mutable(["processHandle"]);
  addTypedMember(members, "subprocess", "join", "record", handle);
  addTypedMember(members, "subprocess", "kill", "null", handle);
  for (const name of ["stdout", "stderr"]) {
    addTypedMember(members, "subprocess", name, "subprocessStream", handle);
  }
  addTypedMember(members, "subprocess", "isProcessHandle", "boolean", mutable([""]));
  addTypedMember(members, "subprocess", "ok", "boolean", mutable(["record"]));
  addTypedMember(members, "subprocess", "requireSuccess", "record", mutable(["record"]));
  const pipeline = mutable(["array|sequence", "number", "record"]);
  addTypedMember(members, "subprocess", "runPipelineSync", "bytes", pipeline, 2);
  addTypedMember(members, "subprocess", "spawnPipeline", "task", pipeline, 2);
  return members;
}
