import { hashMembers } from "./digest-members.js";
import { streamMembers } from "./stream-members.js";
import { subprocessMembers } from "./subprocess-members.js";
import { runtimeHostIo } from "./runtime-host-io.js";

export function hostIoModule(specifier) {
  if (specifier === "jayess:stream") { return { members: streamMembers, emit: runtimeHostIo, key: "host-io" }; }
  if (specifier === "jayess:subprocess") { return { members: subprocessMembers, emit: runtimeHostIo, key: "host-io" }; }
  if (specifier === "jayess:hash") { return { members: hashMembers, emit: runtimeHostIo, key: "host-io" }; }
  return null;
}
