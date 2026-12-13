import { join, mutable, push } from "jayess:array";
import { filePathOperations } from "./file-path-operations.js";
import { addTypedMember } from "./typed-member.js";

export function filePathMembers(members, background) {
  const prefix = background ? "background_fs" : "fs";
  for (const operation of filePathOperations()) {
    const parameters = operation.paths === 2 ? mutable(["string", "string"]) : mutable(["string"]);
    if (operation.options) { push(parameters, "record"); }
    addTypedMember(members, prefix, operation.name, "task", parameters, operation.paths);
    if (!background) {
      addTypedMember(members, prefix, join([operation.name, "Sync"], ""), operation.result, parameters, operation.paths);
    }
  }
}
