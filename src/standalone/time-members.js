import { mutable, push } from "jayess:array";
import { callTypes, findMember, memberList } from "./module-members.js";
import { addTypedMember } from "./typed-member.js";
import { asyncMembers } from "./async-members.js";

export function timeMembers() {
  const members = memberList();
  addTypedMember(members, "time", "millis", "number", callTypes().parameters);
  for (const operation of ["elapsed", "seconds", "minutes"]) {
    addTypedMember(members, "time", operation, "number", mutable(["number"]));
  }
  addTypedMember(members, "time", "formatDuration", "string", mutable(["number"]));
  return members;
}

export function timerMembers() {
  const members = memberList();
  push(members, findMember(asyncMembers(), "sleep"));
  const schedule = mutable(["function", "number", "array"]);
  const handle = mutable(["record"]);
  for (const name of ["setTimeout", "setInterval"]) { addTypedMember(members, "timers", name, "record", schedule, 2); }
  for (const name of ["clearTimeout", "clearInterval"]) { addTypedMember(members, "timers", name, "null", handle); }
  addTypedMember(members, "timers", "isTimerToken", "boolean", mutable([""]));
  addTypedMember(members, "timers", "runNext", "boolean", callTypes().parameters);
  return members;
}
