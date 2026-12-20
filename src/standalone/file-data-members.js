import { join, mutable } from "jayess:array";
import { memberList } from "./module-members.js";
import { addTypedMember } from "./typed-member.js";
import { filePathMembers } from "./file-path-members.js";

function addFileDataMembers(members, background) {
  const prefix = background ? "background_fs" : "fs";
  for (const encoding of [{ suffix: "Text", kind: "string" }, { suffix: "Bytes", kind: "bytes" }]) {
    const path = mutable(["string"]);
    const content = mutable(["string", encoding.kind]);
    const read = join(["read", encoding.suffix], "");
    addTypedMember(members, prefix, read, "task", path);
    if (!background) { addTypedMember(members, prefix, join([read, "Sync"], ""), encoding.kind, path); }
    for (const verb of ["write", "append"]) {
      const name = join([verb, encoding.suffix], "");
      addTypedMember(members, prefix, name, "task", content);
      if (!background) { addTypedMember(members, prefix, join([name, "Sync"], ""), "null", content); }
    }
  }
}

export function filesystemMembers(background) {
  const members = memberList();
  const prefix = background ? "background_fs" : "fs";
  const path = mutable(["string"]);
  const json = mutable(["string", ""]);
  const exclusive = mutable(["string", "string", "boolean"]);
  const nameFragments = mutable(["string", "string"]);
  const crates = mutable(["uuid"]);
  addFileDataMembers(members, background);
  filePathMembers(members, background);
  addTypedMember(members, prefix, "readJson", "task", path);
  addTypedMember(members, prefix, "writeJson", "task", json);
  addTypedMember(members, prefix, "writeNewText", "task", exclusive, 2);
  addTypedMember(members, prefix, "tempFile", "task", nameFragments, 2, crates);
  addTypedMember(members, prefix, "tempDirectory", "task", path, 1, crates);
  if (!background) {
    addTypedMember(members, prefix, "readJsonSync", "json", path);
    addTypedMember(members, prefix, "writeJsonSync", "null", json);
    addTypedMember(members, prefix, "writeNewTextSync", "null", exclusive, 2);
    addTypedMember(members, prefix, "tempFileSync", "string", nameFragments, 2, crates);
    addTypedMember(members, prefix, "tempDirectorySync", "string", path, 1, crates);
  }
  return members;
}
