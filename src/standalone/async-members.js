import { join, length, mutable, push } from "jayess:array";
import { callTypes, memberList, moduleMember } from "./module-members.js";

function add(members, name, parameters, result, minimum = -1) {
  const count = length(parameters);
  push(members, moduleMember(name, "function", join(["runtime::async_", name], ""),
    minimum < 0 ? count : minimum, count, false, callTypes(parameters, result)));
}

export function asyncMembers() {
  const members = memberList();
  for (const name of ["resolved", "rejected"]) { add(members, name, mutable([""]), "task"); }
  for (const name of ["isAsync", "isCancellationToken"]) { add(members, name, mutable([""]), "boolean"); }
  for (const name of ["catchError", "finallyDo"]) { add(members, name, mutable(["task", "function"]), "task"); }
  for (const name of ["all", "allSettled", "allSettledConcurrent", "race", "any"]) {
    add(members, name, mutable(["array|sequence"]), "task");
  }
  for (const name of ["timeout", "withTimeout"]) { add(members, name, mutable(["task", "number"]), "task"); }
  add(members, "sleep", mutable(["number"]), "task");
  add(members, "delay", mutable(["", "number"]), "task");
  add(members, "retry", mutable(["function", "number"]), "task");
  add(members, "waitSync", mutable(["task"]), "");
  add(members, "spawn", mutable(["function", "array"]), "task");
  add(members, "createCancellationToken", callTypes().parameters, "cancellationToken");
  add(members, "cancel", mutable(["cancellationToken", "string"]), "null", 1);
  add(members, "isCancelled", mutable(["cancellationToken"]), "boolean");
  add(members, "cancellationReason", mutable(["cancellationToken"]), "");
  add(members, "whenCancelled", mutable(["cancellationToken"]), "task");
  add(members, "sleepWithCancellation", mutable(["number", "cancellationToken"]), "task");
  add(members, "withCancellation", mutable(["task", "cancellationToken"]), "task");
  add(members, "timeoutWithCancellation", mutable(["task", "number", "cancellationToken"]), "task");
  return members;
}
