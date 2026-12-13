import { join, length, push } from "jayess:array";
import { callTypes, moduleMember } from "./module-members.js";

export function addTypedMember(members, prefix, name, result, parameters, minimum = length(parameters), runtimeCrate = "") {
  const target = join(["runtime::", prefix, "_", name], "");
  push(members, moduleMember(name, "function", target, minimum, length(parameters), false, callTypes(parameters, result), runtimeCrate));
}
