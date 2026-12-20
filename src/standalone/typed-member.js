import { join, length, push } from "jayess:array";
import { callTypes, moduleMember } from "./module-members.js";
import { featureList } from "./cargo-dependencies.js";

export function addTypedMember(members, prefix, name, result, parameters, minimum = length(parameters), runtimeCrates = featureList()) {
  const target = join(["runtime::", prefix, "_", name], "");
  push(members, moduleMember(name, "function", target, minimum, length(parameters), false, callTypes(parameters, result), runtimeCrates));
}
